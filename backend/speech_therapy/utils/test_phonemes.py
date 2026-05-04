from .phoneme_lookup import get_phonemes

# Quick test script
def test_phoneme_lookup():
    words = ["hello", "apple", "autism", "speech"]
    for word in words:
        p = get_phonemes(word)
        print(f"{word}: {p}")

if __name__ == "__main__":
    test_phoneme_lookup()
