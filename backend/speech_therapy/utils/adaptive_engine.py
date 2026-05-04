from ..models import PhonemeMetrics, RepetitionMetrics, SpeechTherapyPrompt # type: ignore
from django.db.models import Avg # type: ignore
import numpy as np # type: ignore

class AdaptiveEngine:
    """
    Decides the next course of action in therapy based on performance metrics.
    """
    def __init__(self, patient):
        self.patient = patient

    def get_next_prompt(self, exclude_ids=None, session_id=None, level=None):
        """
        Decision Tree for next prompt:
        1. If 'level' is explicitly provided, use it.
        2. Rule of 10: Force Level 1 for the first 10 attempts of any session.
        3. Otherwise, use accuracy-based progression between Level 2 and Level 3.
        """
        from ..models import SpeechAttempt # type: ignore
        
        session_count = 0
        # 1. Check if level is forced
        if level and str(level).isdigit():
            new_level = int(level)
        # 1.2. Check current session status
        elif session_id:
            session_count = SpeechAttempt.objects.filter(session_id=session_id).count()
            # 2. Force Level 1 for the "Warm-up" phase (first 10 words)
            if session_count < 10:
                new_level = 1
            else:
                new_level = None
        else:
            new_level = None

        if new_level is None:
            # 3. Determine current level based on history for normal progression
            last_attempt = SpeechAttempt.objects.filter(session__patient=self.patient).order_by('-timestamp').first()
            # Default to 1 if no history found
            current_level = last_attempt.prompt.difficulty_level if last_attempt else 1
            
            # If we just finished the warm-up in this session, ensure we start at least at Level 2
            if session_id and session_count >= 10 and current_level == 1:
                current_level = 2

            # 4. Calculate consistency for higher levels
            recent_attempts = SpeechAttempt.objects.filter(
                session__patient=self.patient,
                prompt__difficulty_level=current_level
            ).order_by('-timestamp')[:5]

            avg_accuracy = 0
            if recent_attempts.exists():
                avg_accuracy = sum(a.accuracy_score for a in recent_attempts) / len(recent_attempts)

            new_level = current_level
            if len(recent_attempts) >= 3:
                if avg_accuracy > 85 and current_level < 3:
                    new_level = current_level + 1
                elif avg_accuracy < 40 and current_level > 1:
                    new_level = current_level - 1

        # 4. Filter prompts by level and exclude EVERYTHING seen before
        seen_ids = SpeechAttempt.objects.filter(
            session__patient=self.patient
        ).values_list('prompt_id', flat=True)
        
        exclude_ids_list = list(set(list(seen_ids) + [int(i) for i in (exclude_ids or []) if str(i).isdigit()]))

        prompts = SpeechTherapyPrompt.objects.filter(
            difficulty_level=new_level, 
            is_active=True,
            is_ai_generated=True
        ).exclude(id__in=exclude_ids_list)
        
        # 5. ON-DEMAND GENERATION: If we are running low on fresh prompts for this level, GET MORE
        # Account for words we are currently skipping/excluding
        unseen_count = prompts.count()

        if unseen_count < 12:
            try:
                from .llm_service import LLMService # type: ignore
                llm = LLMService() # type: ignore
                # GLOBAL EXCLUSION: Get text of ALL existing AI prompts at this level 
                # This ensures Groq never generates something we already have in the DB bank.
                full_history = list(SpeechTherapyPrompt.objects.filter(
                    difficulty_level=new_level,
                    is_ai_generated=True
                ).values_list('text', flat=True))
                
                print(f"Low prompt supply for Level {new_level} (unseen={unseen_count}). Generating on-demand batch of 30...")
                llm.generate_level_content(difficulty_level=new_level, count=30, history=full_history)
                
                # Refresh prompts list after generation
                prompts = SpeechTherapyPrompt.objects.filter(
                    difficulty_level=new_level, 
                    is_active=True,
                    is_ai_generated=True
                ).exclude(id__in=exclude_ids_list)
            except Exception as gen_err:
                print(f"On-demand generation failed: {gen_err}")

        # 6. Prioritize phonemes user is struggling with in this level
        stagnant_phonemes = list(PhonemeMetrics.objects.filter(
            patient=self.patient, 
            is_mastered=False,
            mastery_level__lt=60
        ))
        
        # Shuffle stagnant phonemes to ensure variety at session start
        if stagnant_phonemes:
            import random
            random.shuffle(stagnant_phonemes)

        for phoneme_metric in stagnant_phonemes:
            # Prioritize prompt containing this phoneme at the current difficulty level
            priority_prompts = [
                p for p in prompts 
                if phoneme_metric.phoneme in (p.phonemes or [])
            ]
            if priority_prompts:
                import random
                return random.choice(priority_prompts)

        # 7. Fallback to random prompt at the appropriate level
        # Preference: Give them something they HAVE NOT ATTEMPTED yet if available
        unattempted = prompts.exclude(
            id__in=SpeechAttempt.objects.filter(session__patient=self.patient).values_list('prompt_id', flat=True)
        )
        
        final_prompt = unattempted.order_by('?').first() or prompts.order_by('?').first()
        
        if not final_prompt and exclude_ids_list:
            # If everything else failed, just get any AI prompt at this level
            final_prompt = SpeechTherapyPrompt.objects.filter(
                difficulty_level=new_level, 
                is_active=True,
                is_ai_generated=True
            ).order_by('?').first()

        return final_prompt or SpeechTherapyPrompt.objects.filter(is_active=True, is_ai_generated=True).order_by('?').first()

    def update_metrics(self, attempt):
        """
        Updates PhonemeMetrics and RepetitionMetrics based on a new attempt.
        """
        # Update phoneme-specific accuracy
        expected_phonemes = attempt.prompt.phonemes
        # For each phoneme in the prompt, update the trend
        # (This is a simplified version; real logic would align errors to phonemes)
        for phoneme in set(expected_phonemes):
            metric, created = PhonemeMetrics.objects.get_or_create(
                patient=self.patient,
                phoneme=phoneme
            )
            
            # Update trend
            trend = metric.accuracy_trend or []
            # If phoneme was in errors, lower its score for this attempt
            is_error = phoneme in attempt.phoneme_errors.get('omissions', [])
            score = attempt.accuracy_score if not is_error else attempt.accuracy_score * 0.5
            
            trend.append(score)
            metric.accuracy_trend = trend[-10:] # type: ignore
            
            # Simple mastery calculation
            metric.mastery_level = sum(metric.accuracy_trend) / len(metric.accuracy_trend)
            if metric.mastery_level >= 85 and len(metric.accuracy_trend) >= 5:
                metric.is_mastered = True
            
            metric.save()

        # Update repetition stats
        rep_metric, _ = RepetitionMetrics.objects.get_or_create(
            patient=self.patient,
            prompt=attempt.prompt
        )
        # Calculate slope if we have multiple attempts
        # (Simplified for now)
        rep_metric.save()
