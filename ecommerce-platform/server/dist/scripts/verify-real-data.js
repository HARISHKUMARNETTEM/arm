"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const User_1 = __importDefault(require("../models/User"));
const prediction_service_1 = require("../services/prediction.service");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';
async function verifyRealDataPrediction() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose_1.default.connect(MONGODB_URI);
        console.log('Connected.');
        // Find a user with orders
        // We'll search for a user who has associated orders in the Order collection
        // Or just pick the first user and try.
        const user = await User_1.default.findOne();
        if (!user) {
            console.log('No users found in DB. Cannot verify prediction on real data.');
            return;
        }
        console.log(`Using user: ${user.email} (ID: ${user._id}, Customer ID: ${user.customer_id})`);
        const result = await (0, prediction_service_1.predictChurnForUser)(user._id.toString());
        console.log('Prediction Result:', JSON.stringify(result, null, 2));
    }
    catch (error) {
        console.error('Verification failed:', error);
    }
    finally {
        await mongoose_1.default.disconnect();
    }
}
verifyRealDataPrediction();
