"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictChurn = exports.getAllUsers = void 0;
const User_1 = __importDefault(require("../models/User"));
const prediction_service_1 = require("../services/prediction.service");
const getAllUsers = async (req, res) => {
    try {
        const users = await User_1.default.find().select('-password');
        res.json(users);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching users', error });
    }
};
exports.getAllUsers = getAllUsers;
const predictChurn = async (req, res) => {
    try {
        const { userId } = req.params;
        const prediction = await (0, prediction_service_1.predictChurnForUser)(userId);
        // Update user with result
        await User_1.default.findByIdAndUpdate(userId, {
            churn_risk_level: prediction.risk_level,
            churn_confidence: prediction.confidence_score
        });
        res.json(prediction);
    }
    catch (error) {
        res.status(500).json({ message: 'Error predicting churn', error });
    }
};
exports.predictChurn = predictChurn;
