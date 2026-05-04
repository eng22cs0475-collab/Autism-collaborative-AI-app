import requests

url = 'http://localhost:8000/api/doctors/doctor-data/'

try:
    response = requests.get(url)
    print(f"Status Code: {response.status_code}")
    if response.status_code == 200:
        print("Success! Data received:")
        print(response.json())
    else:
        print(f"Failed! Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
