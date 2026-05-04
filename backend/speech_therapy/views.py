import os
from django.conf import settings
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import (
    SpeechTherapyPrompt,
    SpeechTherapySession,
    SpeechAttempt,
    PhonemeMetrics,
    RepetitionMetrics,
    SpeechProgressSummary
)
from .serializers import (
    SpeechTherapyPromptSerializer,
    SpeechTherapySessionSerializer,
    SpeechAttemptSerializer,
    PhonemeMetricsSerializer,
    SpeechProgressSummarySerializer
)
from .utils.adaptive_engine import AdaptiveEngine
from .utils.phoneme_lookup import get_phonemes
from .utils.llm_service import LLMService
from django.http import HttpResponse
from .utils.behavior_analyzer import BehaviorAnalyzer
from .utils.report_generator import ReportGenerator

# Lazy loader - We do NOT load SpeechAnalyzer at startup to avoid loading
# the Whisper model during manage.py commands (migrations, shell, etc.)
# The model loads on first actual API request.
_analyzer = None
_behavior_analyzer = None

def get_analyzer():
    global _analyzer
    if _analyzer is None:
        from .utils.speech_analyzer import SpeechAnalyzer
        _analyzer = SpeechAnalyzer(model_size="base")
    return _analyzer

def get_behavior_analyzer():
    global _behavior_analyzer
    if _behavior_analyzer is None:
        _behavior_analyzer = BehaviorAnalyzer()
    return _behavior_analyzer


class SpeechTherapyPromptViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SpeechTherapyPrompt.objects.filter(is_active=True)
    serializer_class = SpeechTherapyPromptSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='next')
    def next_prompt(self, request):
        exclude_ids_raw = request.query_params.get('exclude_ids', '')
        exclude_ids = [id.strip() for id in exclude_ids_raw.split(',') if id.strip()]
        session_id = request.query_params.get('session_id')
        patient = getattr(request.user, 'patient_profile', None)
        
        if not patient:
            queryset = SpeechTherapyPrompt.objects.filter(is_active=True).exclude(id__in=exclude_ids)
            prompt = queryset.order_by('?').first() or SpeechTherapyPrompt.objects.filter(is_active=True).order_by('?').first()
        else:
            level = request.query_params.get('level')
            engine = AdaptiveEngine(patient)
            prompt = engine.get_next_prompt(exclude_ids=exclude_ids, session_id=session_id, level=level)

        if not prompt:
            prompt = SpeechTherapyPrompt.objects.filter(is_active=True).order_by('?').first()

        if not prompt:
            return Response({"detail": "No prompts available"}, status=404)

        print(f"DEBUG: next_prompt returning ID {prompt.id} - '{prompt.text[:20]}...' for user {request.user.email}")
        serializer = SpeechTherapyPromptSerializer(prompt)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def skip(self, request, pk=None):
        """
        Record a prompt as skipped so it's not shown again immediately.
        """
        prompt = self.get_object()
        session_id = request.data.get('session_id')
        if not session_id:
            return Response({"error": "session_id required"}, status=400)
        
        from .models import SpeechTherapySession, SpeechAttempt
        session = SpeechTherapySession.objects.filter(id=session_id).first()
        if not session:
            return Response({"error": "Invalid session"}, status=404)

        SpeechAttempt.objects.create(
            session=session,
            prompt=prompt,
            is_skipped=True,
            accuracy_score=0
        )
        return Response({"status": "skipped"})

    @action(detail=True, methods=['get'], url_path='grammar-analysis')
    def grammar_analysis(self, request, pk=None):
        """
        Analyzes the grammar of the specific prompt.
        """
        prompt = self.get_object()
        llm = LLMService()
        analysis = llm.analyze_grammar(prompt.text)
        
        if not analysis:
            return Response({"error": "Failed to analyze grammar"}, status=500)
            
        return Response(analysis)

class SpeechTherapySessionViewSet(viewsets.ModelViewSet):
    serializer_class = SpeechTherapySessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SpeechTherapySession.objects.filter(patient__user=self.request.user)

    def perform_create(self, serializer):
        patient = getattr(self.request.user, 'patient_profile', None)
        if not patient and getattr(self.request.user, 'is_patient', False):
            # Auto-create profile if user is a patient but missing profile
            from patients.models import PatientProfile
            patient = PatientProfile.objects.create(user=self.request.user)
            
        if not patient:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("You must be logged in as a Patient with a valid Profile to start a session.")
        
        session = serializer.save(patient=patient)

        # TRIGGER DYNAMIC CONTENT GENERATION
        try:
            print(f"--- Debug: Starting session for user {self.request.user.username} (Account ID: {self.request.user.id}) ---")
            from .utils.llm_service import LLMService
            from .utils.adaptive_engine import AdaptiveEngine
            import threading
            
            # 1. Determine current level
            last_attempt = SpeechAttempt.objects.filter(
                session__patient=patient,
                prompt__is_ai_generated=True
            ).order_by('-timestamp').first()
            current_level = last_attempt.prompt.difficulty_level if last_attempt else 1

            # 2. Get history to avoid repeats
            history_texts = SpeechAttempt.objects.filter(
                session__patient=patient
            ).order_by('-timestamp').values_list('prompt__text', flat=True)[:20]

            def bg_generate():
                try:
                    print(f"--- Debug: Background LLM generation started for Level {current_level} ---")
                    llm = LLMService()
                    llm.generate_level_content(difficulty_level=current_level, count=10, history=list(history_texts))
                    print(f"--- Debug: Background LLM generation completed successfully ---")
                except Exception as bg_err:
                    print(f"--- Debug: Background LLM generation failed: {bg_err} ---")

            # 3. Start generation in thread
            threading.Thread(target=bg_generate, daemon=True).start()
            print(f"--- Debug: Initialized background generation thread and returning session {session.id} ---")

        except Exception as e:
            print(f"Dynamic content pre-generation trigger failed: {e}")

    @action(detail=True, methods=['post'], url_path='end')
    def end_session(self, request, pk=None):
        session = self.get_object()
        session.end_time = timezone.now()
        # Calculate final metrics if needed
        session.save()
        return Response({"status": "Session ended"})

    @action(detail=True, methods=['get'], url_path='download-report')
    def download_report(self, request, pk=None):
        try:
            session = self.get_object()
            attempts = session.attempts.all()
            from .utils.report_generator import ReportGenerator
            generator = ReportGenerator()
            
            pdf_buffer = generator.generate_session_report(session, attempts)
            response = HttpResponse(pdf_buffer.getvalue(), content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="session_{session.id}_report.pdf"'
            return response
        except Exception as e:
            import traceback
            import os
            error_details = traceback.format_exc()
            with open(os.path.join(os.path.dirname(__file__), 'error_log.txt'), 'w') as f:
                f.write(error_details)
            traceback.print_exc()
            return HttpResponse(f"Error generating report: {str(e)}", status=500)

    def list(self, request, *args, **kwargs):
        """
        List all past sessions for the current patient.
        """
        queryset = self.get_queryset().order_by('-start_time')
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='memory')
    def memory_profile(self, request):
        """
        Returns a high-level aggregate of patient progress (strengths/weaknesses).
        """
        patient = getattr(request.user, 'patient_profile', None)
        if not patient:
            return Response({"error": "Patient profile not found"}, status=404)
        
        from django.db.models import Avg, Count
        # Aggregate phoneme mastery
        mastery_stats = PhonemeMetrics.objects.filter(patient=patient).values('phoneme', 'mastery_level', 'is_mastered')
        
        # Aggregate session trends
        recent_sessions = SpeechTherapySession.objects.filter(patient=patient).order_by('-start_time')[:10]
        session_avg = recent_sessions.aggregate(Avg('avg_accuracy'))['avg_accuracy__avg'] or 0
        
        # Clinical strengths/weaknesses (simplified)
        strengths = [m['phoneme'] for m in mastery_stats if m['is_mastered']]
        weaknesses = [m['phoneme'] for m in mastery_stats if not m['is_mastered'] and m['mastery_level'] < 50]

        return Response({
            "avg_accuracy": round(session_avg, 1),
            "total_sessions": SpeechTherapySession.objects.filter(patient=patient).count(),
            "mastered_phonemes": strengths,
            "struggling_phonemes": weaknesses,
            "recent_scores": [round(s.avg_accuracy, 1) for s in recent_sessions]
        })

class SpeechAttemptViewSet(viewsets.ModelViewSet):
    serializer_class = SpeechAttemptSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SpeechAttempt.objects.filter(session__patient__user=self.request.user)


    @action(detail=False, methods=['post'], url_path='analyze')
    def analyze_attempt(self, request):
        """
        Receives audio file and prompt_id, performs analysis, and stores result.
        """
        prompt_id = request.data.get('prompt_id')
        session_id = request.data.get('session_id')
        audio_file = request.FILES.get('audio')

        if not all([prompt_id, session_id, audio_file]):
            return Response({"error": "Missing prompt_id, session_id, or audio file"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            prompt = SpeechTherapyPrompt.objects.get(id=prompt_id)
            session = SpeechTherapySession.objects.get(id=session_id)
        except (SpeechTherapyPrompt.DoesNotExist, SpeechTherapySession.DoesNotExist):
            return Response({"error": "Prompt or Session not found"}, status=status.HTTP_404_NOT_FOUND)

        audio_path = None
        try:
            # 1. Save temporary audio file
            temp_dir = os.path.join(settings.MEDIA_ROOT, 'temp_speech')
            os.makedirs(temp_dir, exist_ok=True)
            audio_path = os.path.join(temp_dir, f"session_{session_id}_prompt_{prompt_id}_{os.urandom(4).hex()}.wav")
            
            with open(audio_path, 'wb+') as destination:
                for chunk in audio_file.chunks():
                    destination.write(chunk)

            # 2. Transcribe
            transcription_result = get_analyzer().transcribe(audio_path)
            spoken_text = transcription_result['text']
            segments = transcription_result['segments']

            # 3. Phoneme Comparison
            comparison = get_analyzer().compare_phonemes(prompt.text, spoken_text)
            
            # 4. Stress & Confidence
            stress_conf = get_analyzer().detect_stress_and_confidence(segments, transcribed_text=spoken_text, audio_path=audio_path)

            # 5. Determine Repetition Index
            rep_count = SpeechAttempt.objects.filter(session=session, prompt=prompt).count() + 1

            # 6. Create Attempt Record
            attempt = SpeechAttempt.objects.create(
                session=session,
                prompt=prompt,
                spoken_text=spoken_text,
                repetition_index=rep_count,
                accuracy_score=comparison['accuracy_score'],
                phoneme_errors={
                    "omissions": comparison['missing_phonemes'],
                    "substitutions": comparison['substituted_phonemes']
                },
                phoneme_stability_score=comparison.get('accuracy_score', 0),
                confidence_score=stress_conf['confidence_score'],
                stress_flag=stress_conf['stress_flag'],
                audio_path=audio_path,
                duration=segments[-1]['end'] if segments else 0,
                avg_volume=stress_conf['avg_volume']
            )

            # 6.1 Run New Behavioral Model (Non-Destructive)
            try:
                behavior_insights = get_behavior_analyzer().analyze_behavior(audio_path)
                attempt.behavioral_insights = behavior_insights
                attempt.save()
            except Exception as beh_err:
                print(f"Behavioral script failed, ignoring: {beh_err}")

            # 6.2 update real-time session stats
            attempts = SpeechAttempt.objects.filter(session=session, is_skipped=False)
            if attempts.exists():
                session.total_attempts = attempts.count()
                session.avg_accuracy = sum(a.accuracy_score for a in attempts) / session.total_attempts
                if attempt.stress_flag:
                    session.stress_events += 1
                session.save()
            
            # 7. Update Metrics for Adaptive Engine
            try:
                engine = AdaptiveEngine(session.patient)
                engine.update_metrics(attempt)
            except Exception as engine_err:
                print(f"Adaptive Engine update failed: {engine_err}")

            # 7. Generate Feedback (AI-DRIVEN for Level 2/3)
            feedback_data = self._generate_feedback(attempt, comparison, stress_conf)

            # Save the generated feedback back to the attempt for the progress report
            attempt.llm_feedback = feedback_data.get("feedback", "")
            attempt.super_tip = feedback_data.get("focus_area", "")
            attempt.clinical_alerts = feedback_data.get("clinical_alerts", [])
            attempt.save()

            return Response({
                "id": attempt.id,
                "spoken_text": spoken_text,
                "accuracy_score": attempt.accuracy_score,
                "phoneme_errors": attempt.phoneme_errors,
                "stress_flag": attempt.stress_flag,
                "confidence_score": attempt.confidence_score,
                "feedback": feedback_data.get("feedback"),
                "badge": feedback_data.get("badge"),
                "focus_area": feedback_data.get("focus_area"),
                "clinical_alerts": feedback_data.get("clinical_alerts", []),
                "detailed_breakdown": feedback_data.get("detailed_breakdown"),
                "behavioral_insights": attempt.behavioral_insights,
                "session_stats": {
                    "avg_accuracy": round(session.avg_accuracy, 1),
                    "total_attempts": session.total_attempts,
                    "stress_events": session.stress_events
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            import traceback
            print("Speech Analysis Exception:")
            traceback.print_exc()
            return Response({"error": f"AI analysis failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        finally:
            # Optional cleanup
            pass

    def _generate_feedback(self, attempt, comparison=None, metrics=None):
        """
        Generates supportive feedback. Uses Groq for Level 2/3 and rules for Level 1.
        """
        from .utils.llm_service import LLMService
        llm = LLMService()
        
        # 1. Try AI Feedback for Level 2/3 (or high complexity)
        if attempt.prompt.difficulty_level >= 2 or len(attempt.prompt.text.split()) > 3:
            try:
                ai_feedback = llm.generate_speech_feedback(
                    difficulty_level=attempt.prompt.difficulty_level,
                    accuracy_score=attempt.accuracy_score,
                    spoken_text=attempt.spoken_text,
                    expected_text=attempt.prompt.text,
                    metrics=metrics or {}
                )
                if ai_feedback:
                    return ai_feedback
            except Exception as e:
                print(f"AI Feedback failed, falling back to rules: {e}")

        # 2. Rule-based Fallback (Level 1 Style)
        import re
        expected = attempt.prompt.text.lower().strip()
        spoken = attempt.spoken_text.lower().strip()
        clean_spoken = re.sub(r'[^\w\s]', '', spoken)
        words_spoken = clean_spoken.split()

        res = {"feedback": "", "badge": "🗣️", "focus_area": "", "clinical_alerts": []}

        # Pause / Hesitation check (Level 1 prioritization)
        pause_count = metrics.get('pause_count', 0) if metrics else 0
        hes_count = metrics.get('hesitation_count', 0) if metrics else 0
        p_segs = metrics.get('paused_segments', []) if metrics else []
        h_segs = metrics.get('hesitated_segments', []) if metrics else []

        if pause_count > 0:
            res["clinical_alerts"].append({
                "icon": "🛑",
                "message": f"Long Clinical Pause detected ({pause_count} gaps). Let's work on flow!"
            })
            if pause_count == 1:
                pause_context = f" before or during '{p_segs[0]}'" if p_segs else ""
                res["feedback"] = f"Great attempt! I noticed a Long Clinical Pause{pause_context} (a significant gap that interrupts the flow of speech). Let's try to say it a bit more continuously."
                res["focus_area"] = f"Focus on reducing the long gap before '{p_segs[0]}', let's try to link the sounds together!" if p_segs else "Focus on reducing long gaps between sounds."
            else:
                pause_words = "', '".join(p_segs)
                res["feedback"] = f"Great effort! I noticed {pause_count} Long Clinical Pauses (significant gaps) around '{pause_words}'. Let's try to speak more smoothly by connecting these words."
                res["focus_area"] = f"Focus on the transitions between '{pause_words}' to keep your speech flowing."
            return res
            
        if hes_count > 0:
            res["clinical_alerts"].append({
                "icon": "⏳",
                "message": "Hesitation detected. Try connecting the words more smoothly!"
            })
            if hes_count == 1:
                hes_context = f" around '{h_segs[0]}'" if h_segs else ""
                res["feedback"] = f"Good job! You had a Hesitation{hes_context} (brief uncertainty or search for words). Let's try to speak with more confidence and a smoother rhythm next time."
            else:
                hes_words = "', '".join(h_segs)
                res["feedback"] = f"Nice work! You had {hes_count} Hesitations around '{hes_words}'. Practice saying these words together to help your rhythm."
            return res

        # Repetitive speech check
        if len(words_spoken) > 1 and all(w == words_spoken[0] for w in words_spoken):
            res["clinical_alerts"].append({ "icon": "🔁", "message": "Repetition detected. Say it just once!" })
            res["feedback"] = "You're doing great! Try to say the word just once slowly."
            return res
        
        # Single Alphabet check
        test_spoken = clean_spoken
        if len(test_spoken) == 1 and test_spoken.isalpha():
            res["feedback"] = "You spoke one letter. Try to say the whole word!"
            return res
            
        # High Accuracy check
        if attempt.accuracy_score >= 85:
            res["feedback"] = "Perfect! You're mastering these sounds."
            res["badge"] = "🌟 Superstar"
            return res

        # Partial Word / Incomplete Sentence check
        is_partial = False
        clean_expected = re.sub(r'[^\w\s]', '', expected)
        
        # Check if spoken text matches the start of the expected text (prefix matching)
        if len(clean_spoken) > 1 and clean_expected.startswith(clean_spoken) and len(clean_spoken) < len(clean_expected) * 0.9:
            is_partial = True
        # Check phoneme-level matching for words
        elif comparison:
            exp_p = comparison.get('expected_phonemes', [])
            spk_p = comparison.get('spoken_phonemes', [])
            if exp_p and spk_p and len(spk_p) < len(exp_p) * 0.8:
                # Check if the spoken sequence is a prefix of the expected sequence
                if all(exp_p[i] == spk_p[i] for i in range(len(spk_p))):
                    is_partial = True

        if is_partial:
            res["clinical_alerts"].append({ "icon": "⏹️", "message": "Incomplete speech. Finish the whole thought!" })
            res["feedback"] = "You're doing great! You started well, but try to complete the whole sentence or paragraph."
            res["focus_area"] = "Focus on finishing the entire phrase without stopping early."
            return res

        # Completely different word check
        if attempt.accuracy_score < 30 and len(words_spoken) > 0:
             res["clinical_alerts"].append({ "icon": "❓", "message": "Pronunciation gap. Listen to the word again!" })
             res["feedback"] = f"That sounds a bit like '{spoken}'. Let's try '{attempt.prompt.text}' again!"
             return res

        if attempt.accuracy_score >= 60:
            res["feedback"] = "Good job! Almost there. Focus on the sounds you missed."
            return res
            
        res["feedback"] = "That's a good try! Let's practice it once more together."
        return res

class PhonemeMetricsViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PhonemeMetricsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PhonemeMetrics.objects.filter(patient__user=self.request.user)

class SpeechProgressSummaryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SpeechProgressSummarySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SpeechProgressSummary.objects.filter(patient__user=self.request.user)
