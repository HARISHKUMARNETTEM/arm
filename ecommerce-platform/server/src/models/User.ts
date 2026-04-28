import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
    customer_id: string; // From Olist dataset (optional mapping)
    customer_unique_id: string; // from Olist
    customer_zip_code_prefix: number;
    customer_city: string;
    customer_state: string;
    email: string; // Added for platform auth
    password?: string; // Added for platform auth
    createdAt: Date;
    churn_risk_level?: string;
    churn_confidence?: number;
}

const UserSchema: Schema = new Schema({
    customer_id: { type: String, unique: true, sparse: true },
    customer_unique_id: { type: String, unique: true, sparse: true },
    customer_zip_code_prefix: { type: Number },
    customer_city: { type: String },
    customer_state: { type: String },
    name: { type: String },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // Hash this in controller
    createdAt: { type: Date, default: Date.now },
    churn_risk_level: { type: String },
    churn_confidence: { type: Number }
});

export default mongoose.model<IUser>('User', UserSchema);
