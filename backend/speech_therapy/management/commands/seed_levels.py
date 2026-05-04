from django.core.management.base import BaseCommand
from speech_therapy.models import SpeechTherapyPrompt
from speech_therapy.utils.phoneme_lookup import get_phonemes

class Command(BaseCommand):
    help = 'Seed speech therapy prompts for Levels 1, 2, and 3'

    def handle(self, *args, **kwargs):
        # Clear existing prompts to avoid duplicates if needed
        # SpeechTherapyPrompt.objects.all().delete()

        prompts_data = [
            # LEVEL 1: WORDS
            {'text': 'Sparrow', 'difficulty_level': 1, 'visual_cue_icon': '🐦'},
            {'text': 'Parrot', 'difficulty_level': 1, 'visual_cue_icon': '🦜'},
            {'text': 'Eagle', 'difficulty_level': 1, 'visual_cue_icon': '🦅'},
            {'text': 'Owl', 'difficulty_level': 1, 'visual_cue_icon': '🦉'},
            {'text': 'Forest', 'difficulty_level': 1, 'visual_cue_icon': '🌲'},
            {'text': 'River', 'difficulty_level': 1, 'visual_cue_icon': '🌊'},
            {'text': 'Garden', 'difficulty_level': 1, 'visual_cue_icon': '🏡'},
            {'text': 'Willow', 'difficulty_level': 1, 'visual_cue_icon': '🌿'},
            {'text': 'Oak', 'difficulty_level': 1, 'visual_cue_icon': '🌳'},
            {'text': 'Pine', 'difficulty_level': 1, 'visual_cue_icon': '🌲'},
            {'text': 'Apple', 'difficulty_level': 1, 'visual_cue_icon': '🍎'},
            {'text': 'Banana', 'difficulty_level': 1, 'visual_cue_icon': '🍌'},
            {'text': 'Cookie', 'difficulty_level': 1, 'visual_cue_icon': '🍪'},
            {'text': 'Elephant', 'difficulty_level': 1, 'visual_cue_icon': '🐘'},
            {'text': 'Icecream', 'difficulty_level': 1, 'visual_cue_icon': '🍦'},
            {'text': 'Kangaroo', 'difficulty_level': 1, 'visual_cue_icon': '🦘'},
            {'text': 'Mountain', 'difficulty_level': 1, 'visual_cue_icon': '⛰️'},
            {'text': 'Robot', 'difficulty_level': 1, 'visual_cue_icon': '🤖'},
            {'text': 'Sunshine', 'difficulty_level': 1, 'visual_cue_icon': '☀️'},
            {'text': 'Umbrella', 'difficulty_level': 1, 'visual_cue_icon': '☂️'},
            {'text': 'Tiger', 'difficulty_level': 1, 'visual_cue_icon': '🐅'},
            {'text': 'Lion', 'difficulty_level': 1, 'visual_cue_icon': '🦁'},
            {'text': 'Monkey', 'difficulty_level': 1, 'visual_cue_icon': '🐒'},
            {'text': 'Zebra', 'difficulty_level': 1, 'visual_cue_icon': '🦓'},
            {'text': 'Giraffe', 'difficulty_level': 1, 'visual_cue_icon': '🦒'},
            {'text': 'Rocket', 'difficulty_level': 1, 'visual_cue_icon': '🚀'},
            {'text': 'Balloon', 'difficulty_level': 1, 'visual_cue_icon': '🎈'},
            {'text': 'Chair', 'difficulty_level': 1, 'visual_cue_icon': '🪑'},
            {'text': 'Window', 'difficulty_level': 1, 'visual_cue_icon': '🪟'},
            {'text': 'Kitchen', 'difficulty_level': 1, 'visual_cue_icon': '🍳'},

            # LEVEL 2: SENTENCES
            {'text': 'I want to play.', 'difficulty_level': 2, 'visual_cue_icon': '🎲'},
            {'text': 'The sun is hot.', 'difficulty_level': 2, 'visual_cue_icon': '🔥'},
            {'text': 'Please help me now.', 'difficulty_level': 2, 'visual_cue_icon': '🙋'},
            {'text': 'I like eating apples.', 'difficulty_level': 2, 'visual_cue_icon': '🍎'},
            {'text': 'The dog says woof.', 'difficulty_level': 2, 'visual_cue_icon': '🐕'},
            {'text': 'Wash your hands please.', 'difficulty_level': 2, 'visual_cue_icon': '🧼'},
            {'text': 'It is time for bed.', 'difficulty_level': 2, 'visual_cue_icon': '🛌'},
            {'text': 'Give me the blue ball.', 'difficulty_level': 2, 'visual_cue_icon': '🔵'},
            {'text': 'Look at the pretty birds.', 'difficulty_level': 2, 'visual_cue_icon': '🐦'},
            {'text': 'I can count to ten.', 'difficulty_level': 2, 'visual_cue_icon': '🔢'},

            # LEVEL 3: PARAGRAPHS
            {
                'text': 'The sun is shining today. I can see the blue sky. It is a beautiful day for a walk in the park.', 
                'difficulty_level': 3, 'visual_cue_icon': '🌳'
            },
            {
                'text': 'The little cat was hungry. She meowed loudly for some food. After eating, she curled up and fell asleep.', 
                'difficulty_level': 3, 'visual_cue_icon': '🐈'
            },
            {
                'text': 'I planted a small seed in the garden. I watered it every day. Soon, a tiny green leaf started to grow.', 
                'difficulty_level': 3, 'visual_cue_icon': '🌱'
            },
            {
                'text': 'We went to the beach yesterday. We built a big sandcastle and swam in the water. We had a lot of fun.', 
                'difficulty_level': 3, 'visual_cue_icon': '🏖️'
            },
            {
                'text': 'My robot is made of metal. He has bright red eyes and strong arms. He can help me clean my room.', 
                'difficulty_level': 3, 'visual_cue_icon': '🤖'
            }
        ]

        count = 0
        for data in prompts_data:
            # Generate phonemes for each word in the text
            words = data['text'].lower().split()
            all_phonemes = []
            for w in words:
                p = get_phonemes(w)
                if p:
                    all_phonemes.extend(p)
            
            obj, created = SpeechTherapyPrompt.objects.get_or_create(
                text=data['text'],
                defaults={
                    'difficulty_level': data['difficulty_level'],
                    'visual_cue_icon': data['visual_cue_icon'],
                    'phonemes': all_phonemes
                }
            )
            if created:
                count += 1

        self.stdout.write(self.style.SUCCESS(f'Successfully seeded {count} new prompts across 3 difficulty levels.'))
