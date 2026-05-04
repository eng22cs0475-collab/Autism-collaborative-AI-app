import os
import json
from groq import Groq

def test_groq():
    api_key = "your_groq_api_key_here"
    try:
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": "Hello. Are you online?"}],
            temperature=0,
            max_tokens=10
        )
        print("SUCCESS:", completion.choices[0].message.content)
    except Exception as e:
        print("FAILURE:", str(e))

if __name__ == "__main__":
    test_groq()
