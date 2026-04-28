
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/Product';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const products = [
    {
        product_category_name: 'sports_leisure',
        price: 129.99,
        description: 'Professional Asics running shoes for high performance.',
        imageUrl: '/images/asics.jpg',
        stock: 50,
        product_photos_qty: 1,
        product_weight_g: 500
    },
    {
        product_category_name: 'sports_leisure',
        price: 29.99,
        description: 'Official size and weight basketball for indoor/outdoor play.',
        imageUrl: '/images/basketball.jpg',
        stock: 100,
        product_photos_qty: 1,
        product_weight_g: 600
    },
    {
        product_category_name: 'sports_leisure',
        price: 249.99,
        description: 'Complete cricket kit with bat, ball, and protective gear.',
        imageUrl: '/images/cricket.jpg',
        stock: 20,
        product_photos_qty: 1,
        product_weight_g: 2000
    },
    {
        product_category_name: 'sports_leisure',
        price: 34.99,
        description: 'Professional football, sturdy and reliable.',
        imageUrl: '/images/football.jpg',
        stock: 75,
        product_photos_qty: 1,
        product_weight_g: 450
    },
    {
        product_category_name: 'fashion_male_clothing',
        price: 59.99,
        description: 'Comfortable cotton hoodie for casual wear.',
        imageUrl: '/images/hoodie.jpg',
        stock: 100,
        product_photos_qty: 1,
        product_weight_g: 300
    },
    {
        product_category_name: 'fashion_shoes',
        price: 89.99,
        description: 'Classic Nike sneakers for everyday style.',
        imageUrl: '/images/nike.jpg',
        stock: 40,
        product_photos_qty: 1,
        product_weight_g: 600
    },
    {
        product_category_name: 'fashion_male_clothing',
        price: 49.99,
        description: 'Formal shirt, perfect for office and events.',
        imageUrl: '/images/shirt.jpg',
        stock: 80,
        product_photos_qty: 1,
        product_weight_g: 200
    },
    {
        product_category_name: 'fashion_shoes',
        price: 79.99,
        description: 'Comfortable Sketchers walking shoes.',
        imageUrl: '/images/sketchers.jpg',
        stock: 60,
        product_photos_qty: 1,
        product_weight_g: 550
    },
    {
        product_category_name: 'fashion_male_clothing',
        price: 19.99,
        description: 'Basic cotton t-shirt.',
        imageUrl: '/images/tshirt.jpg',
        stock: 200,
        product_photos_qty: 1,
        product_weight_g: 150
    }
];

const seedProducts = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        await Product.deleteMany({});
        console.log('Cleared existing products');

        await Product.insertMany(products);
        console.log('Seeded products successfully');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding products:', error);
        process.exit(1);
    }
};

seedProducts();
