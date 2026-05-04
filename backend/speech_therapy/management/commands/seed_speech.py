from django.core.management.base import BaseCommand
from speech_therapy.models import TherapyMode, SpeechExercise

class Command(BaseCommand):
    help = 'Seed initial speech therapy modes and exercises'

    def handle(self, *args, **kwargs):
        # 1. Create Therapy Modes
        modes = [
            {'name': 'Repetitive (RST)', 'slug': 'rst', 'description': 'Motor speech reinforcement through intentional repetition.'},
            {'name': 'Phoneme & Articulation', 'slug': 'phoneme', 'description': 'Targeting specific speech sounds and clarity.'},
            {'name': 'Functional Request', 'slug': 'functional', 'description': 'Using speech for real-world needs and requests.'},
            {'name': 'Emotion-Bound', 'slug': 'emotional', 'description': 'Linking speech with emotional expression and regulation.'},
            {'name': 'Social Turn-Taking', 'slug': 'social', 'description': 'Simulating conversational flow and responses.'},
        ]

        mode_objs = {}
        for m in modes:
            obj, created = TherapyMode.objects.get_or_create(slug=m['slug'], defaults=m)
            mode_objs[m['slug']] = obj
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created mode: {m["name"]}'))

        # 2. Add some initial exercises
        exercises = [
            # RST / Phoneme
            {'mode': 'phoneme', 'target_text': 'Apple', 'phonetic_guide': '/ˈæp.əl/', 'visual_cue_icon': '🍎', 'difficulty_level': 1},
            {'mode': 'phoneme', 'target_text': 'Lamp', 'phonetic_guide': '/læmp/', 'visual_cue_icon': '💡', 'difficulty_level': 1},
            
            # Repetitive
            {'mode': 'rst', 'target_text': 'Ba-Ba-Ba', 'phonetic_guide': '/ba ba ba/', 'visual_cue_icon': '🐑', 'difficulty_level': 1},
            
            # Functional
            {'mode': 'functional', 'target_text': 'I want water', 'phonetic_guide': '', 'visual_cue_icon': '💧', 'difficulty_level': 2},
            {'mode': 'functional', 'target_text': 'Help me please', 'phonetic_guide': '', 'visual_cue_icon': '🙋', 'difficulty_level': 2},

            # Emotional
            {'mode': 'emotional', 'target_text': 'I feel happy', 'phonetic_guide': '', 'visual_cue_icon': '😊', 'difficulty_level': 2},
            {'mode': 'emotional', 'target_text': 'I am angry', 'phonetic_guide': '', 'visual_cue_icon': '😠', 'difficulty_level': 2},
        ]

        for e in exercises:
            mode_obj = mode_objs.get(e['mode'])
            if mode_obj:
                exercise_data = e.copy()
                exercise_data['mode'] = mode_obj
                obj, created = SpeechExercise.objects.get_or_create(
                    target_text=e['target_text'], 
                    mode=mode_obj, 
                    defaults=exercise_data
                )
                if created:
                    self.stdout.write(self.style.SUCCESS(f'Created exercise: {e["target_text"]}'))

        self.stdout.write(self.style.SUCCESS('Seeding complete!'))
