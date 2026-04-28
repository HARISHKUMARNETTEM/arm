import mongoose, { Document, Schema } from 'mongoose';

export interface ICartItem {
    product_id: string;
    quantity: number;
}

export interface ICart extends Document {
    user_id: string;
    items: ICartItem[];
    updatedAt: Date;
}

const CartSchema: Schema = new Schema({
    user_id: { type: String, required: true, unique: true },
    items: [{
        product_id: { type: String, required: true, ref: 'Product' },
        quantity: { type: Number, required: true, min: 1 }
    }],
    updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model<ICart>('Cart', CartSchema);
