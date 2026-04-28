import axios from 'axios';
import { FeatureExtractionService } from './feature-extraction.service';

/**
 * Predict churn risk for a user using ML model
 * Extracts 54 features and sends to Python ML service
 */
export const predictChurnForUser = async (userId: string) => {
    try {
        const featureService = new FeatureExtractionService();
        const features = await featureService.extractAllFeatures(userId);

        console.log('Extracted features for ML prediction:', {
            featureCount: Object.keys(features).length,
            userId
        });

        const response = await axios.post('http://localhost:5001/predict', features);
        return response.data;

    } catch (error) {
        console.error('Prediction error:', error);
        throw error;
    }
};
