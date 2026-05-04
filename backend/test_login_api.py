import requests
import json

url = "http://localhost:8000/api/accounts/login/"
payload = {
    "username": "admin@gmail.com",
    "password": "Admin@1234",
    "role": "admin"
}

try:
    print(f"Sending request to {url}...")
    response = requests.post(url, json=payload)
    print(f"Status Code: {response.status_code}")
    print(f"Response Body: {response.text}")
except Exception as e:
    print(f"Error: {e}")
