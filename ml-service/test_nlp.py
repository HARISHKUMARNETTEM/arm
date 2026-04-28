"""
Test script to verify NLP service is working
"""
import requests
import json

# Test NLP endpoint
url = "http://localhost:5001/generate-review-response"
data = {
    "review_text": "Great product! Fast shipping!",
    "rating": 5,
    "product_name": "Wireless Headphones"
}

print("Testing NLP service...")
print(f"URL: {url}")
print(f"Data: {json.dumps(data, indent=2)}")
print()

try:
    response = requests.post(url, json=data, timeout=10)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"Error: {e}")
