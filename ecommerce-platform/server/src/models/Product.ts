import mongoose, { Document, Schema } from 'mongoose';

export interface IProduct extends Document {
    product_id: string; // Olist ID
    product_category_name: string;
    product_name_lenght?: number;
    product_description_lenght?: number;
    product_photos_qty?: number;
    product_length_cm?: number;
    product_height_cm?: number;
    product_width_cm?: number;
    price: number; // Added for platform
    description: string; // Added for platform
    imageUrl: string; // Added for platform
    stock: number; // Added for platform
}

const ProductSchema: Schema = new Schema({
    product_id: { type: String, unique: true, default: () => new mongoose.Types.ObjectId().toString() },
    product_category_name: { type: String, required: true },
    product_name_lenght: { type: Number },
    product_description_lenght: { type: Number },
    product_photos_qty: { type: Number },
    product_length_cm: { type: Number },
    product_height_cm: { type: Number },
    product_width_cm: { type: Number },
    price: { type: Number, required: true },
    description: { type: String },
    imageUrl: { type: String },
    stock: { type: Number, default: 0 }
});

export default mongoose.model<IProduct>('Product', ProductSchema);
