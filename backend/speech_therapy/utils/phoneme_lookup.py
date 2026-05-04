import os
import re

class PhonemeLookup:
    """
    Utility to load and query the CMU Pronouncing Dictionary (cmudict.dict).
    """
    _instance = None
    _dictionary = {}

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(PhonemeLookup, cls).__new__(cls)
            cls._instance._load_dictionary()
        return cls._instance

    def _load_dictionary(self):
        """
        Parses cmudict.dict into a memory-efficient dictionary structure.
        Expects format: 'word PH1 PH2 PH3'
        Handles variations like 'word(2) PH1 PH2 PH3'
        """
        dict_path = os.path.join(os.path.dirname(__file__), 'cmudict.dict')
        
        if not os.path.exists(dict_path):
            print(f"Warning: cmudict.dict not found at {dict_path}")
            return

        try:
            with open(dict_path, 'r', encoding='latin-1') as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue
                    
                    # Split by space
                    parts = line.split()
                    if len(parts) < 2:
                        continue
                    
                    word = parts[0].lower()
                    # Remove variation marker like (2)
                    word = re.sub(r'\(\d+\)$', '', word)
                    
                    phonemes = parts[1:]
                    
                    # If word already in dict, we keep the first one (primary pronunciation)
                    # or could store list of pronunciations if needed.
                    # Requirement says "Provide function: get_phonemes(word)"
                    if word not in self._dictionary:
                        self._dictionary[word] = phonemes
        except Exception as e:
            print(f"Error loading CMUdict: {e}")

    def get_phonemes(self, word):
        """
        Returns a list of phonemes for a given word.
        Returns None if word not found.
        """
        if not word:
            return None
        
        clean_word = word.lower().strip()
        # Remove punctuation
        clean_word = re.sub(r'[^\w\s]', '', clean_word)
        
        return self._dictionary.get(clean_word)

# Global helper function as requested
def get_phonemes(word):
    return PhonemeLookup().get_phonemes(word)
