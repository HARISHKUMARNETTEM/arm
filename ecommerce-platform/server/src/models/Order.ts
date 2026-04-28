import mongoose, { Document, Schema } from 'mongoose';

export interface IOrderItem {
    product_id: string;
    seller_id?: string;
    shipping_limit_date?: Date;
    price: number;
    freight_value?: number;
    quantity: number;
}

export interface IOrder extends Document {
    order_id: string;
    customer_id: string;
    order_status: string;
    order_purchase_timestamp: Date;
    order_approved_at?: Date;
    order_delivered_carrier_date?: Date;
    order_delivered_customer_date?: Date;
    order_estimated_delivery_date: Date;
    items: IOrderItem[];
    payment_type?: string;
    payment_installments?: number;
    payment_value?: number;
    total_amount: number;
}

const OrderItemSchema = new Schema({
    product_id: { type: String, required: true },
    seller_id: String,
    shipping_limit_date: Date,
    price: { type: Number, required: true },
    freight_value: { type: Number, default: 0 },
    quantity: { type: Number, required: true, default: 1 }
}, { _id: false });

const OrderSchema = new Schema({
    order_id: {
        type: String,
        unique: true,
        default: () => new mongoose.Types.ObjectId().toString()
    },
    customer_id: { type: String, required: true },
    order_status: { type: String, required: true, default: 'created' },
    order_purchase_timestamp: { type: Date, required: true, default: Date.now },
    order_approved_at: Date,
    order_delivered_carrier_date: Date,
    order_delivered_customer_date: Date,
    order_estimated_delivery_date: { type: Date, required: true },
    items: { type: [OrderItemSchema], required: true },
    payment_type: String,
    payment_installments: Number,
    payment_value: Number,
    total_amount: { type: Number, required: true }
});


export default mongoose.model<IOrder>('Order', OrderSchema);
