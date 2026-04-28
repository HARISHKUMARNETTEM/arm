"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const OrderItemSchema = new mongoose_1.Schema({
    product_id: { type: String, required: true },
    seller_id: String,
    shipping_limit_date: Date,
    price: { type: Number, required: true },
    freight_value: { type: Number, default: 0 },
    quantity: { type: Number, required: true, default: 1 }
}, { _id: false });
const OrderSchema = new mongoose_1.Schema({
    order_id: {
        type: String,
        unique: true,
        default: () => new mongoose_1.default.Types.ObjectId().toString()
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
exports.default = mongoose_1.default.model('Order', OrderSchema);
