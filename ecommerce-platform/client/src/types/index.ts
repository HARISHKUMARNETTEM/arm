/**
 * TypeScript Types for ML Predictions
 */

export interface ChurnPrediction {
    will_churn: boolean;
    confidence_score: number;
    risk_level: 'Low' | 'Medium' | 'High';
    recommendation: string;
}

export interface User {
    _id: string;
    email: string;
    customer_id: string;
    customer_state?: string;
    customer_city?: string;
    customer_zip_code?: string;
    churn_risk_level?: 'Low' | 'Medium' | 'High';
    churn_confidence?: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface Product {
    _id: string;
    product_id: string;
    product_category_name: string;
    product_name_length?: number;
    product_description_length?: number;
    product_photos_qty?: number;
    product_length_cm?: number;
    product_height_cm?: number;
    product_width_cm?: number;
    price: number;
    description?: string;
}

export interface Order {
    _id: string;
    order_id: string;
    customer_id: string;
    order_status: string;
    order_purchase_timestamp: string;
    order_approved_at?: string;
    order_delivered_carrier_date?: string;
    order_delivered_customer_date?: string;
    order_estimated_delivery_date?: string;
    items: OrderItem[];
    total_amount: number;
    payment_type?: string;
    payment_value?: number;
}

export interface OrderItem {
    product_id: string;
    seller_id?: string;
    shipping_limit_date?: string;
    price: number;
    freight_value?: number;
    quantity: number;
}

export interface Review {
    _id: string;
    review_id: string;
    order_id: string;
    review_score: number;
    review_comment_title?: string;
    review_comment_message?: string;
    review_creation_date: string;
    review_answer_timestamp?: string;
}

export interface CartItem {
    product: Product;
    quantity: number;
}
