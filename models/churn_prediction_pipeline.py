"""
Churn Prediction Pipeline
Makes predictions with confidence scores for new customers
"""

import pandas as pd
import numpy as np
import pickle
import warnings
warnings.filterwarnings('ignore')

class ChurnPredictor:
    """
    Customer Churn Prediction Pipeline
    Predicts churn probability with confidence scores
    """
    
    def __init__(self, model_dir=None):
        """Load trained model and scaler"""
        import os
        if model_dir is None:
            self.base_dir = os.path.dirname(os.path.abspath(__file__))
        else:
            self.base_dir = model_dir
            
        model_path = os.path.join(self.base_dir, 'best_model.pkl')
        scaler_path = os.path.join(self.base_dir, 'scaler.pkl')
        
        with open(model_path, 'rb') as f:
            self.model = pickle.load(f)
        
        with open(scaler_path, 'rb') as f:
            self.scaler = pickle.load(f)
        
        # Load model name
        with open(os.path.join(self.base_dir, 'best_model_name.txt'), 'r') as f:
            self.model_name = f.read().strip()
        
        # Load feature names
        self.feature_names = pd.read_csv(os.path.join(self.base_dir, 'feature_names.csv'))['feature'].tolist()
        
        print(f"Loaded {self.model_name} model")
        print(f"Expected features: {len(self.feature_names)}")
    
    def predict(self, customer_data):
        """
        Predict churn for customer(s)
        
        Parameters:
        -----------
        customer_data : pd.DataFrame
            Customer features (must match training features)
        
        Returns:
        --------
        pd.DataFrame with predictions and confidence scores
        """
        # Ensure correct feature order
        X = customer_data[self.feature_names]
        
        # Scale features if using Logistic Regression
        if 'Logistic' in self.model_name:
            X_scaled = self.scaler.transform(X)
            predictions = self.model.predict(X_scaled)
            probabilities = self.model.predict_proba(X_scaled)[:, 1]
        else:
            predictions = self.model.predict(X)
            probabilities = self.model.predict_proba(X)[:, 1]
        
        # Create results dataframe
        results = pd.DataFrame({
            'customer_id': range(len(predictions)),
            'churn_prediction': predictions,
            'churn_probability': probabilities,
            'confidence_score': probabilities * 100,  # Convert to percentage
            'risk_level': self._classify_risk(probabilities)
        })
        
        return results
    
    def _classify_risk(self, probabilities):
        """Classify risk level based on probability"""
        risk_levels = []
        for prob in probabilities:
            if prob < 0.3:
                risk_levels.append('Low')
            elif prob < 0.7:
                risk_levels.append('Medium')
            else:
                risk_levels.append('High')
        return risk_levels
    
    def predict_single(self, customer_features):
        """
        Predict churn for a single customer
        
        Parameters:
        -----------
        customer_features : dict
            Dictionary of customer features
        
        Returns:
        --------
        dict with prediction details
        """
        df = pd.DataFrame([customer_features])
        result = self.predict(df)
        
        return {
            'will_churn': bool(result['churn_prediction'].values[0]),
            'confidence_score': float(result['confidence_score'].values[0]),
            'risk_level': result['risk_level'].values[0],
            'recommendation': self._get_recommendation(result['risk_level'].values[0])
        }
    
    def _get_recommendation(self, risk_level):
        """Get actionable recommendation based on risk level"""
        recommendations = {
            'Low': 'Customer is engaged. Continue regular communication.',
            'Medium': 'Customer shows some churn signals. Consider targeted retention campaign.',
            'High': 'Customer at high risk of churning. Immediate intervention recommended (special offer, personal outreach).'
        }
        return recommendations[risk_level]


# ============================================================================
# DEMO USAGE
# ============================================================================
if __name__ == "__main__":
    print("="*80)
    print("CHURN PREDICTION PIPELINE - DEMO")
    print("="*80)
    
    # Initialize predictor
    print("\n[1/3] Initializing predictor...")
    predictor = ChurnPredictor()
    
    # Load test data
    # Load test data
    import os
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    print("\n[2/3] Loading test data...")
    df_test = pd.read_csv(os.path.join(BASE_DIR, 'churn_data_prepared.csv'))
    
    # Make predictions on a sample
    print("\n[3/3] Making predictions on sample...")
    sample_size = 10
    sample_data = df_test.drop('churned', axis=1).head(sample_size)
    
    predictions = predictor.predict(sample_data)
    
    print("\n" + "="*80)
    print("SAMPLE PREDICTIONS")
    print("="*80)
    print(predictions.to_string(index=False))
    
    # Save predictions
    results_dir = os.path.join(BASE_DIR, 'results')
    os.makedirs(results_dir, exist_ok=True)
    save_path = os.path.join(results_dir, 'sample_predictions.csv')
    predictions.to_csv(save_path, index=False)
    print(f"\n✓ Saved sample predictions to: {save_path}")
    
    # Demo single prediction
    print("\n" + "="*80)
    print("SINGLE CUSTOMER PREDICTION EXAMPLE")
    print("="*80)
    
    single_customer = sample_data.iloc[0].to_dict()
    result = predictor.predict_single(single_customer)
    
    print(f"\nPrediction: {'WILL CHURN' if result['will_churn'] else 'WILL STAY'}")
    print(f"Confidence Score: {result['confidence_score']:.2f}%")
    print(f"Risk Level: {result['risk_level']}")
    print(f"Recommendation: {result['recommendation']}")
    
    print("\n" + "="*80)
    print("✓ Pipeline demo complete!")
    print("="*80)
    print("\nUsage in your code:")
    print("```python")
    print("from churn_prediction_pipeline import ChurnPredictor")
    print("")
    print("predictor = ChurnPredictor()")
    print("result = predictor.predict_single(customer_features)")
    print("print(f'Confidence: {result[\"confidence_score\"]:.2f}%')")
    print("```")
    print("="*80 + "\n")
