import os
import json
from openai import OpenAI
from django.conf import settings
from .phoneme_lookup import get_phonemes
from ..models import SpeechTherapyPrompt

class LLMService:
    """
    Handles dynamic content generation using Groq.
    """
    def __init__(self):
        # Groq uses the OpenAI SDK, just pointing to their server
        self.client = OpenAI(
            api_key=getattr(settings, 'GROQ_API_KEY', None),
            base_url="https://api.groq.com/openai/v1"
        )

    def generate_level_content(self, difficulty_level, count=10, history=None):
        """
        Generates a batch of therapy prompts for a specific level.
        Returns a list of created SpeechTherapyPrompt objects.
        """
        if not self.client.api_key:
            print("Error: OPENAI_API_KEY not configured. Falling back to static content.")
            return []

        # Construct specific prompt based on level
        level_map = {1: "single words", 2: "short, simple sentences (3-5 words)", 3: "short paragraphs (2-3 sentences)"}
        prompt_text = f"Generate exactly {count} unique {level_map.get(difficulty_level, 'words')} for a child's speech therapy session (Difficulty Level {difficulty_level}).\n"
        prompt_text += "Requirements:\n"
        prompt_text += "- Age appropriate (3-12 years old).\n"
        prompt_text += "- Varied and engaging topics (animals, space, superheroes, kindness, daily routine).\n"
        prompt_text += f"- LEVEL SPECIFIC: Level 1 must be single words. Level 2 must be simple sentences. Level 3 must be short paragraphs.\n"
        
        if history:
            prompt_text += f"- STRICT NO-REPEAT: Do NOT generate anything that matches or is similar to this global bank of existing words: {', '.join(history)}. I need 100% fresh, new content.\n"
        prompt_text += "- VARIETY: Ensure a wide range of topics so consecutive results don't feel similar.\n"
        
        prompt_text += "- OUTPUT FORMAT: Provide a JSON object with a 'prompts' key containing the array. Each object must have 'text' and 'visual_cue_icon' (an emoji suitable for children).\n"
        prompt_text += "Ex: {\"prompts\": [{\"text\": \"Space Rocket\", \"visual_cue_icon\": \"🚀\"}]}"

        try:
            response = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",  # High-quality Llama 3 model on Groq
                messages=[
                    {"role": "system", "content": "You are a specialized Speech Language Pathologist assistant."},
                    {"role": "user", "content": prompt_text}
                ],
                response_format={"type": "json_object"}
            )

            # Note: GPT-4o often returns json inside a 'content' block. 
            # We need to handle potential 'json' code blocks if they appear.
            raw_content = response.choices[0].message.content
            # Cleanup common markdown artifacts if GPT fails to strictly follow "raw JSON" instruction
            if "```json" in raw_content:
                raw_content = raw_content.split("```json")[1].split("```")[0].strip()
            
            data = json.loads(raw_content)
            # Some models might wrap the array in a key like "prompts" or "words"
            prompts_list = data if isinstance(data, list) else data.get("prompts", data.get("words", []))

            created_prompts = []
            for item in prompts_list[:count]:
                text = item.get("text")
                icon = item.get("visual_cue_icon", "🗣️")
                
                if not text:
                    continue

                # Generate phonemes
                words = text.lower().replace('.', '').replace(',', '').split()
                all_phonemes = []
                for w in words:
                    p = get_phonemes(w)
                    if p:
                        all_phonemes.extend(p)

                prompt, created = SpeechTherapyPrompt.objects.get_or_create(
                    text=text,
                    defaults={
                        'difficulty_level': difficulty_level,
                        'visual_cue_icon': icon,
                        'phonemes': all_phonemes,
                        'is_ai_generated': True,
                        'is_active': True
                    }
                )
                if not created and not prompt.is_ai_generated:
                    prompt.is_ai_generated = True
                    prompt.save()
                
                created_prompts.append(prompt)
            
            return created_prompts

        except Exception as e:
            print(f"GPT-4 Generation Failed: {e}")
            return []

    def generate_speech_feedback(self, difficulty_level, accuracy_score, spoken_text, expected_text, metrics):
        """
        Generates supportive, specialized feedback for Level 2/3 based on speech metrics.
        Returns a dictionary with 'feedback', 'badge', and 'focus_area'.
        """
        if not self.client.api_key:
            return None

        level_context = {
            1: "Single Words (Focus: Clarity & Phonemes)",
            2: "Sentences (Focus: Rhythm, Flow, Fluency)",
            3: "Paragraphs (Focus: Stamina, Breath Control, Expression)"
        }

        prompt = f"""
        Act as an expert Speech Language Pathologist assistant. 
        Analyze technical speech metrics and provide explanatory, clinical, yet supportive feedback for a child.
        
        SESSION CONTEXT:
        - Level: {difficulty_level} ({level_context.get(difficulty_level)})
        - Target: "{expected_text}"
        - Spoken: "{spoken_text}"
        - Accuracy: {accuracy_score}%
        - Rhythm Variance: {metrics.get('rhythm_variance', 'N/A')}
        - Pause Count (Long Gaps): {metrics.get('pause_count', 0)}
        - Hesitation Count (Brief Gaps): {metrics.get('hesitation_count', 0)}
        - Repetition Count: {metrics.get('repetition_count', 0)}
        - Avg Volume (0-100): {metrics.get('avg_volume', 0)}
        - Words Per Minute (WPM): {metrics.get('wpm', 0)}
        - Paused Words: {', '.join(metrics.get('paused_segments', [])) if metrics.get('paused_segments') else 'None'}
        - Hesitated Words: {', '.join(metrics.get('hesitated_segments', [])) if metrics.get('hesitated_segments') else 'None'}

        CLINICAL ASSOCIATION RULES:
        1. FLOW / SPEED (WPM):
           - LOW SPEED (WPM < 20): Categorize as "Slow Flow". Associate with being shy, quiet, underconfident, or having difficulty in expressing.
           - PERFECT SPEED (WPM 20-90): Categorize as "Medium/Right Flow". Praise for a perfect, steady pace.
           - HIGH SPEED (WPM > 90): Categorize as "Fast Flow". Associate with anxiety, excitement, or stress.
        2. VOLUME (0-100):
           - LOW VOLUME (Avg Volume < 30): Associate with being shy, quiet, underconfident, or having difficulty in expressing.
           - PERFECT VOLUME (Avg Volume 30-64): Praise as a perfect, clear volume level.
           - HIGH VOLUME (Avg Volume >= 65): Associate with Anxiety, Pressure, or Stress.
        3. ANXIETY CLUSTER:
           - If (Repetition Count > 0 AND (Pause Count > 1 OR Hesitation Count > 2)): This is a major clinical sign of anxiety and stress. You MUST explicitly mention this cluster and suggest clinical relaxation or slowing down.
        4. REPETITION & PAUSES:
           - Correct any "Repetition Syndrome" politely but firmly.
           - Analyze long pauses/gaps specifically for their impact on flow and rhythm. Provide clinical advice on how to improve these transitions.
           - CLINICAL LABELS: 
             * "Hesitation" (0.2s-0.8s): Brief uncertainty or search for words.
             * "Long Clinical Pause" (>0.8s): Significant gap that interrupts the flow of speech.
           - STRICTURE: If Pause Count > 0 or Hesitation Count > 0, you MUST explicitly use these clinical labels and include their meanings in your narrative.
           - WORD SPECIFICITY: You MUST explicitly mention **ALL** the specific 'Paused Words' and 'Hesitated Words' provided in the context (e.g., "I noticed Long Clinical Pauses before you said 'Rocket' and again before 'Space'"). Do not omit any detected gaps.
        5. INCOMPLETE SPEECH (HALF SPOKEN):
           - If the "Spoken" text is a prefix of the "Target" text or significantly shorter (less than 70% accuracy due to missing words at the end), categorize this as "Incomplete Attempt".
           - Associate this with loss of focus, stamina, or uncertainty.
           - You MUST explicitly encourage the child to "complete the whole sentence" or "finish the thought".
        6. PRONUNCIATION, DIALECT & ACCENT:
           - Continue to prioritize pronunciation accuracy. Analyze and mention any dialect, accent, or rhythmic variations. Suggest corrections for specific phoneme parts if words are said incorrectly.

        REQUIREMENTS:
        1. NARRATIVE FEEDBACK: Write a long, detailed passage like a Physician/Speech Pathologist. Do not just report numbers. Explain the "Why" behind the observations using the clinical associations.
        2. FLOW CATEGORIZATION: You MUST explicitly use the words "Fast Flow", "Slow Flow", or "Medium/Right Flow" in the first sentence.
        3. IMPROVEMENT SUGGESTIONS: Provide specific, actionable suggestions to improve, lower, or maintain volume and speed. (e.g., "To improve clarity, let's try to lower the volume just a bit and focus on the 's' sounds").
        4. ALERTS: If Repetition Count > 0, you MUST include an alert in the `clinical_alerts` array about repetition.
        5. SUPPORTIVE TONE: Always remain 100% encouraging and professional.
        6. Badge & Tip: keep providing a Fun Badge and one "Super Tip".
        7. STRUCTURE: Keep the "detailed_breakdown" object for the UI bars.

        OUTPUT FORMAT (JSON):
        {{
            "feedback": "[Detailed physician-like clinical narrative focusing on Flow, Volume, Anxiety Cluster, Repetitions, Pauses, and Pronunciation]",
            "badge": "...",
            "focus_area": "[Actionable clinical advice/suggestions for improvement]",
            "clinical_alerts": [
                {{ "icon": "🐢", "message": "Slow Flow detected. Let's practice speaking a bit more continuously!" }},
                {{ "icon": "🔊", "message": "Low Volume. Try to speak a bit louder for the microphone!" }},
                {{ "icon": "🔁", "message": "Repetition detected. Let's try to say it just once!" }}
            ],
            "detailed_breakdown": {{
                "accuracy": 1-5,
                "flow": 1-5,
                "rhythm": 1-5,
                "repetition": 1-5,
                "pause_gap": 1-5,
                "volume": 1-5,
                "wpm": {metrics.get('wpm', 0)},
                "avg_volume": {metrics.get('avg_volume', 0)}
            }}
        }}
        """

        try:
            response = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a supportive Speech Pathologist for children."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            raw_content = response.choices[0].message.content
            if "```json" in raw_content:
                raw_content = raw_content.split("```json")[1].split("```")[0].strip()
            
            return json.loads(raw_content)
        except Exception as e:
            print(f"Feedback Generation Failed: {e}")
            return None

    def analyze_grammar(self, text):
        """
        Analyzes the grammar of a sentence or paragraph.
        Identifies Nouns, Verbs, Adjectives, Adverbs, Pronouns, Prepositions, Conjunctions, and Tenses.
        Returns a list of objects: [{"word": "...", "type": "...", "explanation": "..."}]
        """
        if not self.client.api_key:
            return None

        prompt = f"""
        Act as a linguistics expert and speech therapist.
        Analyze the following text and break it down into parts of speech.
        TEXT: "{text}"

        REQUIREMENTS:
        1. Identify the part of speech for EVERY word.
        2. Categories to use: Noun, Verb, Adjective, Adverb, Pronoun, Preposition, Conjunction, Determiner, Particle.
        3. For Verbs, also identify the TENSE (e.g., "Verb (Past Tense)").
        4. Provide a simple, child-friendly explanation for each word's role.
        5. OUTPUT FORMAT: A JSON object with a "grammar_breakdown" key containing a list of objects.
        
        Example Input: "The quick brown fox jumps."
        Example Output:
        {{
            "grammar_breakdown": [
                {{"word": "The", "type": "Determiner", "explanation": "Helps us point to a specific fox."}},
                {{"word": "quick", "type": "Adjective", "explanation": "Tells us how fast the fox is."}},
                {{"word": "brown", "type": "Adjective", "explanation": "Describes the color of the fox."}},
                {{"word": "fox", "type": "Noun", "explanation": "The animal we are talking about."}},
                {{"word": "jumps", "type": "Verb (Present Tense)", "explanation": "An action the fox is doing right now."}}
            ]
        }}
        """

        try:
            response = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a linguistics expert for children's speech therapy."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            raw_content = response.choices[0].message.content
            if "```json" in raw_content:
                raw_content = raw_content.split("```json")[1].split("```")[0].strip()
            
            return json.loads(raw_content)
        except Exception as e:
            print(f"Grammar Analysis Failed: {e}")
            return None

    def generate_knowledge_fact(self):
        """
        Generates a fascinating, educational, and fun fact for a child with autism.
        Outputs JSON with 'fact', 'topic', and 'icon'.
        """
        if not self.client.api_key:
            return {
                "fact": "Did you know that Honey never spoils? Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still perfectly edible!",
                "topic": "Science & Nature",
                "icon": "🍯"
            }

        prompt = """
        Generate a fascinating, educational, and fun fact for a child or teenager.
        The fact should be engaging, easy to understand, and inspiring.
        Pick a random academic subject such as History, Geography, Mathematics, Science, Literature, or Physics.
        
        REQUIREMENTS:
        1. Fact must be 2-4 sentences max relating to the chosen school subject.
        2. Give it a short, categorically engaging 'topic' (e.g., "History Mysteries", "Math Magic", "Geography Wonders").
        3. Pick a single, relevant emoji icon for 'icon'.
        4. OUTPUT FORMAT: A JSON object with keys "fact", "topic", and "icon".
        
        Example:
        {
            "fact": "Did you know that the ancient Romans used geometry to build aqueducts that carried water for miles? Some of them are still standing over 2,000 years later!",
            "topic": "History & Maths",
            "icon": "🏛️"
        }
        """

        try:
            response = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a fun, enthusiastic teacher sharing daily cool facts with kids."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            raw_content = response.choices[0].message.content
            if "```json" in raw_content:
                raw_content = raw_content.split("```json")[1].split("```")[0].strip()
            
            return json.loads(raw_content)
        except Exception as e:
            print(f"Knowledge Fact Generation Failed: {e}")
            return {
                "fact": "Did you know that Honey never spoils? Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still perfectly edible!",
                "topic": "Science & Nature",
                "icon": "🍯"
            }

