import { Request, Response } from 'express';
import Review from '../models/Review';
import Order from '../models/Order';
import Product from '../models/Product';
import axios from 'axios';

export const getReviewsByProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { productId } = req.params;

        // 1. Find all orders that contain this product
        const orders = await Order.find({ 'items.product_id': productId });

        if (!orders.length) {
            res.json([]);
            return;
        }

        // 2. Extract order IDs
        const orderIds = orders.map(order => order.order_id);

        // 3. Find reviews for these orders
        const reviews = await Review.find({ order_id: { $in: orderIds } });

        res.json(reviews);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ message: 'Error fetching reviews', error });
    }
};

export const createReview = async (req: Request, res: Response): Promise<void> => {
    try {
        const { productId, orderId, rating, comment, title } = req.body;

        // Validate required fields
        if (!productId || !orderId || !rating) {
            res.status(400).json({ message: 'Missing required fields' });
            return;
        }

        // Check if order exists and is delivered
        const order = await Order.findOne({ order_id: orderId });
        if (!order) {
            res.status(404).json({ message: 'Order not found' });
            return;
        }

        if (order.order_status !== 'delivered') {
            res.status(400).json({ message: 'You can only review items from delivered orders' });
            return;
        }

        // Check if user actually bought this product in this order
        const itemInOrder = order.items.find((item: any) => item.product_id === productId);
        if (!itemInOrder) {
            res.status(400).json({ message: 'This product is not in the specified order' });
            return;
        }

        // Get product name for personalized response
        let productName = 'your purchase';
        try {
            const product = await Product.findOne({ _id: productId });
            if (product && product.description) {
                productName = product.description;
            }
        } catch (err) {
            console.log('Could not fetch product name, using default');
        }

        // Create and save review immediately for fast response time
        const newReview = new Review({
            order_id: orderId,
            review_score: rating,
            review_comment_title: title,
            review_comment_message: comment,
            review_creation_date: new Date()
        });

        await newReview.save();
        res.status(201).json({ message: 'Review created successfully', review: newReview });

        // Generate automated response using NLP service ASYNCHRONOUSLY in the background
        // This ensures the UI is snappy and the user doesn't wait for ML inference
        axios.post('http://localhost:5001/generate-review-response', {
            review_text: comment || '',
            rating: rating,
            product_name: productName
        }, {
            timeout: 90000 // ML can take some time, give it 90 seconds
        }).then(async (nlpResponse) => {
            if (nlpResponse.data) {
                newReview.automated_response = nlpResponse.data.response;
                newReview.response_sentiment = nlpResponse.data.sentiment;
                newReview.response_confidence = nlpResponse.data.confidence;
                newReview.review_answer_timestamp = new Date();
                await newReview.save();
                console.log(`✓ Generated and saved automated response for review (${nlpResponse.data.sentiment})`);
            }
        }).catch(nlpError => {
            console.error('NLP service error log (continuing without automated response):', 
                nlpError.response?.data || nlpError.message);
        });

    } catch (error) {
        console.error('Error creating review:', error);
        res.status(500).json({ message: 'Error creating review', error });
    }
};
