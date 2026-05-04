import http.client
import json

def test_key_native():
    api_key = "your_groq_api_key_here"
    host = "api.groq.com"
    path = "/openai/v1/chat/completions"
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    data = {
        "model": "llama-3.1-8b-instant",
        "messages": [{"role": "user", "content": "hi"}],
        "max_tokens": 5
    }
    
    try:
        conn = http.client.HTTPSConnection(host)
        conn.request("POST", path, body=json.dumps(data), headers=headers)
        response = conn.getresponse()
        status = response.status
        body = response.read().decode()
        
        if status == 200:
            print("SUCCESS: Key is working perfectly!")
        else:
            print(f"FAILURE: {status} - {body}")
            
        conn.close()
    except Exception as e:
        print(f"ERROR: {str(e)}")

if __name__ == "__main__":
    test_key_native()
