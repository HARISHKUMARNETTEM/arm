
import mongoose from 'mongoose';
import User from '../models/User';
import { predictChurnForUser } from '../services/prediction.service';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';

async function verifyRealDataPrediction() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('Connected.');

        // Find a user with orders
        // We'll search for a user who has associated orders in the Order collection
        // Or just pick the first user and try.
        const user = await User.findOne();

        if (!user) {
            console.log('No users found in DB. Cannot verify prediction on real data.');
            return;
        }

        console.log(`Using user: ${user.email} (ID: ${user._id}, Customer ID: ${user.customer_id})`);

        const result = await predictChurnForUser(user._id.toString());

        console.log('Prediction Result:', JSON.stringify(result, null, 2));

    } catch (error) {
        console.error('Verification failed:', error);
    } finally {
        await mongoose.disconnect();
    }
}

verifyRealDataPrediction();
