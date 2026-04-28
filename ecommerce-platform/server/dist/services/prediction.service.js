"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictChurnForUser = void 0;
const axios_1 = __importDefault(require("axios"));
const feature_extraction_service_1 = require("./feature-extraction.service");
/**
 * Predict churn risk for a user using ML model
 * Extracts 54 features and sends to Python ML service
 */
const predictChurnForUser = async (userId) => {
    try {
        const featureService = new feature_extraction_service_1.FeatureExtractionService();
        const features = await featureService.extractAllFeatures(userId);
        console.log('Extracted features for ML prediction:', {
            featureCount: Object.keys(features).length,
            userId
        });
        const response = await axios_1.default.post('http://localhost:5001/predict', features);
        return response.data;
    }
    catch (error) {
        console.error('Prediction error:', error);
        throw error;
    }
};
exports.predictChurnForUser = predictChurnForUser;
