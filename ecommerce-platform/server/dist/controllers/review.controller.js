"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReview = exports.getReviewsByProduct = void 0;
const Review_1 = __importDefault(require("../models/Review"));
const Order_1 = __importDefault(require("../models/Order"));
const Product_1 = __importDefault(require("../models/Product"));
const axios_1 = __importDefault(require("axios"));
const getReviewsByProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        // 1. Find all orders that contain this product
        const orders = await Order_1.default.find({ 'items.product_id': productId });
        if (!orders.length) {
            res.json([]);
            return;
        }
        // 2. Extract order IDs
        const orderIds = orders.map(order => order.order_id);
        // 3. Find reviews for these orders
        const reviews = await Review_1.default.find({ order_id: { $in: orderIds } });
        res.json(reviews);
    }
    catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ message: 'Error fetching reviews', error });
    }
};
exports.getReviewsByProduct = getReviewsByProduct;
const createReview = async (req, res) => {
    try {
        const { productId, orderId, rating, comment, title } = req.body;
        // Validate required fields
        if (!productId || !orderId || !rating) {
            res.status(400).json({ message: 'Missing required fields' });
            return;
        }
        // Check if order exists and is delivered
        const order = await Order_1.default.findOne({ order_id: orderId });
        if (!order) {
            res.status(404).json({ message: 'Order not found' });
            return;
        }
        if (order.order_status !== 'delivered') {
            res.status(400).json({ message: 'You can only review items from delivered orders' });
            return;
        }
        // Check if user actually bought this product in this order
        const itemInOrder = order.items.find((item) => item.product_id === productId);
        if (!itemInOrder) {
            res.status(400).json({ message: 'This product is not in the specified order' });
            return;
        }
        // Get product name for personalized response
        let productName = 'your purchase';
        try {
            const product = await Product_1.default.findOne({ _id: productId });
            if (product && product.description) {
                productName = product.description;
            }
        }
        catch (err) {
            console.log('Could not fetch product name, using default');
        }
        // Create review
        const newReview = new Review_1.default({
            order_id: orderId,
            review_score: rating,
            review_comment_title: title,
            review_comment_message: comment,
            review_creation_date: new Date()
        });
        // Generate automated response using NLP service
        try {
            const nlpResponse = await axios_1.default.post('http://localhost:5001/generate-review-response', {
                review_text: comment || '',
                rating: rating,
                product_name: productName
            }, {
                timeout: 5000 // 5 second timeout
            });
            if (nlpResponse.data) {
                newReview.automated_response = nlpResponse.data.response;
                newReview.response_sentiment = nlpResponse.data.sentiment;
                newReview.response_confidence = nlpResponse.data.confidence;
                newReview.review_answer_timestamp = new Date();
                console.log(`✓ Generated automated response for review (${nlpResponse.data.sentiment})`);
            }
        }
        catch (nlpError) {
            console.error('NLP service error (continuing without automated response):', nlpError);
            // Continue without automated response if NLP service fails
        }
        await newReview.save();
        res.status(201).json({ message: 'Review created successfully', review: newReview });
    }
    catch (error) {
        console.error('Error creating review:', error);
        res.status(500).json({ message: 'Error creating review', error });
    }
};
exports.createReview = createReview;
