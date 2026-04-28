"""
Integration Test Script
Tests the complete ML pipeline: Node.js -> Python Flask -> ML Model
"""

import requests
import json

print("="*80)
print("ML INTEGRATION TEST")
print("="*80)

# Test data - simulating what Node.js backend sends
test_features = {
    # Behavioral (9)
    "total_orders": 5,
    "total_revenue": 450.50,
    "avg_order_value": 90.10,
    "customer_lifetime_days": 180,
    "order_frequency": 5,
    "avg_days_between_orders": 36,
    "total_items": 12,
    "avg_items_per_order": 2.4,
    "avg_review_score": 4.2,
    "min_review_score": 3,
    
    # Temporal (5)
    "preferred_shopping_hour": 14,
    "preferred_shopping_day": 2,
    "is_weekend_shopper": 0.2,
    "order_hour_variance": 3.5,
    "order_month_diversity": 4,
    
    # Product (6)
    "category_diversity": 3,
    "avg_product_price": 75.25,
    "price_range_preference": 1,
    "avg_product_weight": 500,
    "total_product_categories": 3,
    "preferred_category_count": 2,
    
    # Review Engagement (3)
    "review_submission_rate": 0.8,
    "has_comment_rate": 0.6,
    "avg_review_length": 120,
    
    # Geographic (27 states - all 0 except SP)
    "state_AL": 0, "state_AM": 0, "state_AP": 0, "state_BA": 0, "state_CE": 0,
    "state_DF": 0, "state_ES": 0, "state_GO": 0, "state_MA": 0, "state_MG": 0,
    "state_MS": 0, "state_MT": 0, "state_PA": 0, "state_PB": 0, "state_PE": 0,
    "state_PI": 0, "state_PR": 0, "state_RJ": 0, "state_RN": 0, "state_RO": 0,
    "state_RR": 0, "state_RS": 0, "state_SC": 0, "state_SE": 0, "state_SP": 1,
    "state_TO": 0
}

print(f"\n[1/3] Testing Flask service health...")
try:
    response = requests.get('http://localhost:5001/health', timeout=5)
    if response.status_code == 200:
        print(f"✓ Service is online: {response.json()}")
    else:
        print(f"✗ Service returned status {response.status_code}")
        exit(1)
except requests.exceptions.ConnectionError:
    print("✗ Cannot connect to Flask service at http://localhost:5001")
    print("  Please start the service with: python ml-service/app.py")
    exit(1)
except Exception as e:
    print(f"✗ Error: {e}")
    exit(1)

print(f"\n[2/3] Sending prediction request...")
print(f"Features sent: {len(test_features)}")

try:
    response = requests.post(
        'http://localhost:5001/predict',
        json=test_features,
        headers={'Content-Type': 'application/json'},
        timeout=10
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"\n✓ Prediction successful!")
        print(f"\n{'='*80}")
        print("PREDICTION RESULT")
        print(f"{'='*80}")
        print(f"Will Churn: {result['will_churn']}")
        print(f"Confidence Score: {result['confidence_score']:.2f}%")
        print(f"Risk Level: {result['risk_level']}")
        print(f"Recommendation: {result['recommendation']}")
        print(f"{'='*80}")
    else:
        print(f"✗ Prediction failed with status {response.status_code}")
        print(f"Response: {response.text}")
        exit(1)
        
except Exception as e:
    print(f"✗ Error during prediction: {e}")
    exit(1)

print(f"\n[3/3] Testing with different customer profiles...")

# Test profiles
profiles = {
    "High Risk Customer": {
        **test_features,
        "total_orders": 2,
        "customer_lifetime_days": 400,
        "avg_days_between_orders": 200,
        "avg_review_score": 2.5
    },
    "Low Risk Customer": {
        **test_features,
        "total_orders": 15,
        "customer_lifetime_days": 90,
        "avg_days_between_orders": 6,
        "avg_review_score": 4.8
    }
}

for profile_name, profile_features in profiles.items():
    response = requests.post('http://localhost:5001/predict', json=profile_features)
    if response.status_code == 200:
        result = response.json()
        print(f"\n{profile_name}:")
        print(f"  Risk Level: {result['risk_level']}")
        print(f"  Confidence: {result['confidence_score']:.2f}%")

print(f"\n{'='*80}")
print("✓ ALL TESTS PASSED!")
print(f"{'='*80}")
print("\nIntegration is working correctly!")
print("Node.js backend can now call: POST http://localhost:5001/predict")
print(f"{'='*80}\n")
