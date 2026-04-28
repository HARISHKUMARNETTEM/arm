"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllOrders = exports.getOrdersByCustomer = exports.createOrder = void 0;
const Order_1 = __importDefault(require("../models/Order"));
const mongoose_1 = __importDefault(require("mongoose"));
const createOrder = async (req, res) => {
    try {
        const { customer_id, items, total_amount } = req.body;
        // In a real app, validate items/stock here.
        // Instant delivery logic as requested
        const now = new Date();
        const orderData = {
            customer_id,
            items,
            total_amount,
            order_status: 'delivered', // Instant delivery
            order_purchase_timestamp: now,
            order_approved_at: now,
            order_delivered_carrier_date: now,
            order_delivered_customer_date: now, // Critical for review logic
            order_estimated_delivery_date: now
        };
        console.log('Creating order with instant delivery:', orderData);
        const newOrder = new Order_1.default(orderData);
        await newOrder.save();
        console.log('Order created successfully:', newOrder.order_id);
        // Convert to plain object to ensure all fields are serialized
        const orderObject = newOrder.toObject();
        res.status(201).json({ message: 'Order created successfully', order: orderObject });
    }
    catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order', error });
    }
};
exports.createOrder = createOrder;
const getOrdersByCustomer = async (req, res) => {
    try {
        const { customerId } = req.params;
        // Use aggregation to join with products collection to get images
        const orders = await Order_1.default.aggregate([
            { $match: { customer_id: customerId } },
            { $sort: { order_purchase_timestamp: -1 } },
            { $unwind: '$items' },
            {
                $lookup: {
                    from: 'products', // Collection name usually lowercase plural of model
                    localField: 'items.product_id',
                    foreignField: '_id', // Assuming product_id in items matches _id of Product
                    as: 'productDetails'
                }
            },
            // Since product_id in seed script might be string vs ObjectId, we might need a different approach if the above lookup fails.
            // However, assuming standard mongoose usage:
            {
                $addFields: {
                    'items.productDetails': { $arrayElemAt: ['$productDetails', 0] }
                }
            },
            {
                $group: {
                    _id: '$_id',
                    order_id: { $first: '$order_id' },
                    customer_id: { $first: '$customer_id' },
                    order_status: { $first: '$order_status' },
                    order_purchase_timestamp: { $first: '$order_purchase_timestamp' },
                    order_estimated_delivery_date: { $first: '$order_estimated_delivery_date' },
                    order_delivered_customer_date: { $first: '$order_delivered_customer_date' },
                    total_amount: { $first: '$total_amount' },
                    items: { $push: '$items' }
                }
            },
            { $sort: { order_purchase_timestamp: -1 } }
        ]);
        // If aggregation is too complex due to schema (e.g. string vs ObjectId ids), 
        // a simpler approach is finding orders then manually populating.
        // But let's try populating if we change the schema to use ref. 
        // Since we didn't set up refs in the schema, aggregation is safest or manual mapping.
        // Fallback: Aggregation might return empty if types don't match. 
        // Let's stick to a manual mapping approach which is robust for this specific simple app.
        const rawOrders = await Order_1.default.find({ customer_id: customerId }).sort({ order_purchase_timestamp: -1 });
        const ordersWithImages = await Promise.all(rawOrders.map(async (order) => {
            const itemsWithDetails = await Promise.all(order.items.map(async (item) => {
                const product = await mongoose_1.default.model('Product').findOne({ _id: item.product_id });
                return {
                    ...item, // item is a subdocument, need to be careful
                    product_id: item.product_id,
                    price: item.price,
                    quantity: item.quantity,
                    imageUrl: product ? product.imageUrl : null,
                    description: product ? product.description : 'Product'
                };
            }));
            const orderObj = order.toObject();
            return { ...orderObj, items: itemsWithDetails };
        }));
        res.json(ordersWithImages);
    }
    catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error fetching orders', error });
    }
};
exports.getOrdersByCustomer = getOrdersByCustomer;
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order_1.default.find().sort({ order_purchase_timestamp: -1 });
        res.json(orders);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching all orders', error });
    }
};
exports.getAllOrders = getAllOrders;
