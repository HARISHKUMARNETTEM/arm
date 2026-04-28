/**
 * Quick script to create a delivered test order
 * Run with: npx ts-node src/scripts/quick-test-order.ts
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from '../models/Order';
import User from '../models/User';
import Product from '../models/Product';

dotenv.config();

const createQuickTestOrder = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce';
        await mongoose.connect(mongoUri);
        console.log('✓ Connected to MongoDB');

        // Get any user
        let user = await User.findOne();

        if (!user) {
            console.log('No users found, checking if we can find customer_id from existing orders...');
            const existingOrder = await Order.findOne();
            if (existingOrder) {
                console.log(`Using customer_id from existing order: ${existingOrder.customer_id}`);
                // Create a minimal user object for reference
                const customer_id = existingOrder.customer_id;

                // Find products
                const products = await Product.find().limit(2);
                if (products.length === 0) {
                    console.error('✗ No products found.');
                    process.exit(1);
                }

                // Create order
                const items = products.map(p => ({
                    product_id: p.product_id,
                    price: p.price,
                    quantity: 1
                }));

                const total = items.reduce((sum, item) => sum + item.price, 0);
                const now = new Date();
                const purchaseDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
                const deliveredDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days ago

                const order = new Order({
                    customer_id,
                    order_status: 'delivered',
                    order_purchase_timestamp: purchaseDate,
                    order_delivered_customer_date: deliveredDate,
                    order_estimated_delivery_date: new Date(purchaseDate.getTime() + 7 * 24 * 60 * 60 * 1000),
                    items,
                    total_amount: total
                });

                await order.save();
                console.log('\n✓ Delivered order created!');
                console.log(`Order ID: ${order.order_id}`);
                console.log(`Status: delivered`);
                console.log(`Customer ID: ${customer_id}`);
                console.log('\nGo to "My Orders" to see it and write a review!');

                await mongoose.disconnect();
                process.exit(0);
            } else {
                console.error('✗ No users or orders found. Please use the app to create an account and place an order first.');
                process.exit(1);
            }
        }

        // If user exists, proceed normally
        const products = await Product.find().limit(2);
        if (products.length === 0) {
            console.error('✗ No products found.');
            process.exit(1);
        }

        const items = products.map(p => ({
            product_id: p.product_id,
            price: p.price,
            quantity: 1
        }));

        const total = items.reduce((sum, item) => sum + item.price, 0);
        const now = new Date();
        const purchaseDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
        const deliveredDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

        const order = new Order({
            customer_id: user.customer_id,
            order_status: 'delivered',
            order_purchase_timestamp: purchaseDate,
            order_delivered_customer_date: deliveredDate,
            order_estimated_delivery_date: new Date(purchaseDate.getTime() + 7 * 24 * 60 * 60 * 1000),
            items,
            total_amount: total
        });

        await order.save();
        console.log('\n✓ Delivered order created!');
        console.log(`Order ID: ${order.order_id}`);
        console.log(`User: ${user.email}`);
        console.log(`Status: delivered`);
        console.log('\nGo to "My Orders" to see it and write a review!');

        await mongoose.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('✗ Error:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
};

createQuickTestOrder();
