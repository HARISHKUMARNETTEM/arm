from flask import Flask, request, jsonify
from flask_cors import CORS
import sys
import os
import pandas as pd

# Add parent directory to path to import models code
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Change working directory to project root so 'models/' paths work
os.chdir(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from models.churn_prediction_pipeline import ChurnPredictor
from recommendation_service import ProductRecommender

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize predictor
try:
    predictor = ChurnPredictor()
    print("ChurnPredictor initialized successfully")
except Exception as e:
    print(f"Error initializing predictor: {e}")
    predictor = None

# Initialize NLP service
try:
    from nlp_service import ReviewResponseGenerator
    nlp_generator = ReviewResponseGenerator()
    print("NLP Review Response Generator initialized successfully")
except Exception as e:
    print(f"Error initializing NLP service: {e}")
    nlp_generator = None

# Initialize Recommender
try:
    recommender = ProductRecommender()
    print("Recommender System initialized successfully")
except Exception as e:
    print(f"Error initializing Recommender: {e}")
    recommender = None

@app.route('/predict', methods=['POST'])
def predict():
    if not predictor:
        return jsonify({'error': 'Model not initialized'}), 500
    
    try:
        data = request.json
        result = predictor.predict_single(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/generate-review-response', methods=['POST'])
def generate_review_response():
    """Generate automated response to customer review"""
    if not nlp_generator:
        return jsonify({'error': 'NLP service not initialized'}), 500
    
    try:
        data = request.json
        review_text = data.get('review_text', '')
        rating = data.get('rating', 3)
        product_name = data.get('product_name', 'your purchase')
        
        # Generate response
        result = nlp_generator.generate_response(review_text, rating, product_name)
        
        return jsonify({
            'response': result['response'],
            'sentiment': result['sentiment'],
            'confidence': result['confidence'],
            'aspects': result.get('aspects', []),
            'inference_time_ms': result.get('inference_time_ms'),
            'model': result.get('model')
        })
    except Exception as e:
        print(f"Error generating review response: {e}")
        return jsonify({'error': str(e)}), 400

@app.route('/recommend', methods=['POST'])
def recommend():
    """Get personalized product recommendations"""
    if not recommender:
        return jsonify({'error': 'Recommendation service not initialized'}), 500
    
    try:
        data = request.json
        user_id = data.get('user_id')
        past_categories = data.get('past_categories', [])
        limit = data.get('limit', 10)
        is_churn_risk = data.get('is_churn_risk', False)
        
        result = recommender.get_recommendations(past_categories, user_id, is_churn_risk=is_churn_risk, limit=limit)
        return jsonify(result)
    except Exception as e:
        print(f"Error in recommendation logic: {e}")
        return jsonify({'error': str(e)}), 400

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'online',
        'churn_model_loaded': predictor is not None,
        'nlp_model_loaded': nlp_generator is not None,
        'recommender_loaded': recommender is not None
    })

if __name__ == '__main__':
    print("\n" + "="*80)
    print("ML SERVICE STARTING")
    print("="*80)
    print("Services available:")
    print("  - Churn Prediction: /predict")
    print("  - Review Response: /generate-review-response")
    print("  - Recommendations: /recommend")
    print("  - Health Check: /health")
    print("="*80 + "\n")
    app.run(port=5001, debug=True, use_reloader=False)
