from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from .models import ParentProfile, ChildTask, ProgressReport, ParentFeedback
from .serializers import ParentProfileUpdateSerializer, ChildTaskSerializer, ProgressReportSerializer, ParentFeedbackSerializer
from patients.models import PatientProfile

def get_child_user(parent_user):
    """Helper to find the child's User account associated with this parent."""
    try:
        # Link via Registered Parent name (string match is the current DB convention)
        parent_full_name = parent_user.get_full_name()
        if parent_full_name:
            patient_profile = PatientProfile.objects.filter(registered_parent__iexact=parent_full_name).first()
            if patient_profile:
                return patient_profile.user
        
        # Fallback: check ParentProfile.child_name vs Patient User names
        profile = ParentProfile.objects.get(user=parent_user)
        if profile.child_name:
            patient_profile = PatientProfile.objects.filter(user__first_name__iexact=profile.child_name.split()[0]).first()
            if patient_profile:
                return patient_profile.user
    except Exception as e:
        print(f"Error in get_child_user: {e}")
    return parent_user

class ParentProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, created = ParentProfile.objects.get_or_create(user=request.user)
        serializer = ParentProfileUpdateSerializer(profile, context={'request': request})
        return Response(serializer.data)

    def put(self, request):
        profile, created = ParentProfile.objects.get_or_create(user=request.user)
        serializer = ParentProfileUpdateSerializer(profile, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChildTaskView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tasks = ChildTask.objects.filter(user=request.user)
        serializer = ChildTaskSerializer(tasks, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = ChildTaskSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChildTaskDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            task = ChildTask.objects.get(pk=pk, user=request.user)
            task.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ChildTask.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


class ProgressReportListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        patient_id = request.query_params.get('patientId')
        
        # If doctor is requesting a specific patient's report
        if patient_id and getattr(request.user, 'role', '') == 'doctor':
            try:
                patient = PatientProfile.objects.get(pk=patient_id)
                child_user = patient.user
                child_name = patient.user.get_full_name() or patient.user.username
            except PatientProfile.DoesNotExist:
                return Response({"error": "Patient not found"}, status=status.HTTP_404_NOT_FOUND)
        else:
            # Standard parent lookup
            child_user = get_child_user(request.user)
            child_name = 'Your Child'
            try:
                profile = ParentProfile.objects.get(user=request.user)
                child_name = profile.child_name
            except ParentProfile.DoesNotExist:
                pass

        reports = ProgressReport.objects.filter(user=child_user)
        serializer = ProgressReportSerializer(reports, many=True)
        return Response({
            'child_name': child_name,
            'reports': serializer.data
        })


class SeedProgressReportsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        child_user = get_child_user(request.user)
        # Delete old dummy reports first so we always get fresh rich data
        ProgressReport.objects.filter(user=child_user, is_dummy=True).delete()

        categories = [
            ('speech', 'Speech Therapy', {
                'labels': ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
                'scores': [52, 60, 65, 72, 78, 85],
                'overall_score': 85,
                'trend': 'improving',
                'strengths': ['Vocabulary Growth', 'Sentence Formation', 'Story Retelling'],
                'weaknesses': ['Complex Pronunciation', 'Fluency Under Pressure'],
                'alert': None,
                'details': 'Vocabulary expanded by 20%. Pronunciation of multi-syllabic words significantly improved. Sentence complexity has moved from 3-word to 5-word structures.'
            }, 'Excellent progress in verbal communication. The child now initiates conversations more frequently. Continue with social stories and role-play exercises at home.'),

            ('emotion', 'Emotion Recognition', {
                'labels': ['Happy', 'Sad', 'Angry', 'Surprised', 'Fear', 'Disgust'],
                'scores': [95, 88, 72, 65, 55, 48],
                'overall_score': 72,
                'trend': 'stable',
                'strengths': ['Basic Emotion Identification', 'Facial Expression Matching'],
                'weaknesses': ['Sarcasm Detection', 'Complex Social Cues', 'Subtle Disappointment'],
                'alert': 'Fear and disgust recognition dropped 8% — consider additional visual training exercises.',
                'details': 'High accuracy in basic emotions (happy, sad). Working on complex social cues like sarcasm and subtle emotional blends. Contextual emotion understanding is at 60%.'
            }, 'Basic emotion recognition is mastered. Focus on context-based emotional responses. Use picture cards showing mixed emotions during daily conversations.'),

            ('social_tracker', 'Social Interaction', {
                'labels': ['Peer Play', 'Eye Contact', 'Sharing', 'Turn Taking', 'Greetings', 'Group Work'],
                'scores': [40, 65, 50, 75, 80, 35],
                'overall_score': 58,
                'trend': 'needs_attention',
                'strengths': ['Greeting Peers', 'Turn Taking in Games'],
                'weaknesses': ['Spontaneous Peer Play', 'Group Collaboration', 'Conflict Resolution'],
                'alert': 'Peer play and group work scores are below 50% — schedule structured play-dates with guided activities.',
                'details': 'Improved eye contact during structured sessions (up 15%). Spontaneous peer interaction remains challenging. Group collaboration needs significant support.'
            }, 'Social confidence is growing in structured settings. Practice turn-taking and sharing in playground settings. Consider enrolling in a small social skills group.'),

            ('social_story', 'Social Story Builder', {
                'labels': ['Story Logic', 'Empathy Level', 'Solution Finding', 'Perspective Taking'],
                'scores': [80, 70, 85, 60],
                'overall_score': 74,
                'trend': 'improving',
                'strengths': ['Logical Sequencing', 'Creative Problem Solving'],
                'weaknesses': ['Perspective Taking', 'Emotional Vocabulary in Stories'],
                'alert': None,
                'details': 'Able to construct logical consequences in stories. Shows 30% improvement in describing character feelings. Can now create 4-panel social stories independently.'
            }, 'Great imagination! The child is successfully internalizing social scripts. Encourage them to create stories about real-life situations they find challenging.'),

            ('games', 'Games', {
                'labels': ['Memory Match', 'Puzzle Solver', 'Color Sort', 'Pattern Builder', 'Speed Challenge'],
                'scores': [95, 80, 100, 88, 72],
                'overall_score': 87,
                'trend': 'improving',
                'strengths': ['Pattern Recognition', 'Visual Memory', 'Color Sorting'],
                'weaknesses': ['Speed Under Pressure', 'Multi-step Strategy'],
                'alert': None,
                'details': 'Pattern recognition skills are exceptional. Cognitive processing speed increased by 15%. Visual memory is in the 90th percentile for age group.'
            }, 'Strong cognitive foundations. The child excels at visual-spatial tasks. Introduce more complex multi-step strategy games to build executive function skills.'),

            ('quiz', 'Quiz', {
                'labels': ['Math', 'Science', 'Social Studies', 'Language', 'General Knowledge'],
                'scores': [88, 75, 55, 82, 70],
                'overall_score': 74,
                'trend': 'stable',
                'strengths': ['Mathematical Reasoning', 'Language Comprehension'],
                'weaknesses': ['Social Studies Concepts', 'Abstract Thinking'],
                'alert': 'Social studies score dropped below 60% — use visual timelines and story-based learning.',
                'details': 'Responds well to visual quiz formats. Mathematical reasoning is strong. Social studies comprehension needs diagram-based and story-based learning approaches.'
            }, 'Steady academic progress across most subjects. Use more visual aids for social studies concepts. Math skills are a real strength — consider advanced challenges.'),

            ('study', 'Study Progress', {
                'labels': ['Focus Duration', 'Task Completion', 'Independent Work', 'Note Taking', 'Homework Accuracy'],
                'scores': [45, 90, 30, 55, 78],
                'overall_score': 60,
                'trend': 'needs_attention',
                'strengths': ['Task Completion Rate', 'Homework Accuracy'],
                'weaknesses': ['Sustained Focus', 'Independent Study', 'Self-directed Learning'],
                'alert': 'Focus duration and independent work are significantly below target — implement 10-minute focused work blocks with breaks.',
                'details': 'High completion rate for given tasks (90%). Sustained focus beyond 15 minutes is challenging. Independent work initiation needs structured prompting.'
            }, 'Task-oriented and diligent when guided. Work on building independent study habits with visual checklists and timer-based focus blocks (10 min work, 3 min break).'),
        ]

        for cat_code, cat_name, data, feedback in categories:
            ProgressReport.objects.create(
                user=child_user,
                category=cat_code,
                data=data,
                feedback=feedback,
                is_dummy=True
            )

        return Response({'message': f'Successfully seeded {len(categories)} enriched reports.'})


class ParentFeedbackView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        feedbacks = ParentFeedback.objects.filter(user=request.user)
        serializer = ParentFeedbackSerializer(feedbacks, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = ParentFeedbackSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
