import { Request, Response } from 'express';
import User from '../models/User';
import { predictChurnForUser } from '../services/prediction.service';

export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users', error });
    }
};

export const predictChurn = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const prediction = await predictChurnForUser(userId);

        // Update user with result
        await User.findByIdAndUpdate(userId, {
            churn_risk_level: prediction.risk_level,
            churn_confidence: prediction.confidence_score
        });

        res.json(prediction);
    } catch (error) {
        res.status(500).json({ message: 'Error predicting churn', error });
    }
};
