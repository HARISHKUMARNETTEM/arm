import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
    review_id: string;
    order_id: string;
    review_score: number; // 1-5
    review_comment_title?: string;
    review_comment_message?: string;
    review_creation_date: Date;
    review_answer_timestamp?: Date;
    automated_response?: string;
    response_sentiment?: string;
    response_confidence?: number;
}

const ReviewSchema: Schema = new Schema({
    review_id: { type: String, unique: true, default: () => new mongoose.Types.ObjectId().toString() },
    order_id: { type: String, required: true },
    review_score: { type: Number, required: true, min: 1, max: 5 },
    review_comment_title: { type: String },
    review_comment_message: { type: String },
    review_creation_date: { type: Date, default: Date.now },
    review_answer_timestamp: { type: Date },
    automated_response: { type: String },
    response_sentiment: { type: String },
    response_confidence: { type: Number }
});

export default mongoose.model<IReview>('Review', ReviewSchema);
