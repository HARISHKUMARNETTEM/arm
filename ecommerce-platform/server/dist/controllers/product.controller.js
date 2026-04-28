"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedProducts = exports.getProductById = exports.getRandomProducts = exports.getTrendingProducts = exports.getPersonalizedRecommendations = exports.getProducts = void 0;
const Product_1 = __importDefault(require("../models/Product"));
const Order_1 = __importDefault(require("../models/Order"));
const axios_1 = __importDefault(require("axios"));
const getProducts = async (req, res) => {
    try {
        const products = await Product_1.default.find();
        res.json(products);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching products', error });
    }
};
exports.getProducts = getProducts;
const getPersonalizedRecommendations = async (req, res) => {
    try {
        const userId = req.params.userId;
        // 1. Fetch user's past orders
        const pastOrders = await Order_1.default.find({ customer_id: userId });
        let pastCategories = [];
        if (pastOrders.length > 0) {
            // Unwind product IDs from orders
            const productIds = pastOrders.flatMap(order => order.items.map(item => item.product_id));
            // Get unique categories for these products
            const products = await Product_1.default.find({ product_id: { $in: productIds } });
            const categories = new Set(products.map(p => p.product_category_name));
            pastCategories = Array.from(categories);
        }
        // 2. Query ML Service
        const mlResponse = await axios_1.default.post('http://localhost:5001/recommend', {
            user_id: userId,
            past_categories: pastCategories,
            limit: 10
        });
        const recommendedIds = mlResponse.data.recommended_product_ids || [];
        // 3. Fetch full product objects
        let recommendations = await Product_1.default.find({ product_id: { $in: recommendedIds } });
        // ML service might return fewer items or fail to find matches (Cold start)
        if (recommendations.length < 5) {
            const padLen = 10 - recommendations.length;
            const extra = await Product_1.default.find({ product_id: { $nin: recommendedIds } }).limit(padLen);
            recommendations = [...recommendations, ...extra];
        }
        res.json({
            strategy: mlResponse.data.strategy_used || 'Fallback',
            products: recommendations
        });
    }
    catch (error) {
        console.error("Error fetching recommendations, falling back.", error.message);
        // Fallback to latest products
        try {
            const fallbackProducts = await Product_1.default.find().limit(10);
            res.json({ strategy: 'Fallback Error', products: fallbackProducts });
        }
        catch (e) {
            res.status(500).json({ message: 'Error fetching recommendations' });
        }
    }
};
exports.getPersonalizedRecommendations = getPersonalizedRecommendations;
const getTrendingProducts = async (req, res) => {
    try {
        // Aggregate to find most ordered products
        const trendingQuery = await Order_1.default.aggregate([
            { $unwind: "$items" },
            { $group: { _id: "$items.product_id", totalSold: { $sum: "$items.quantity" } } },
            { $sort: { totalSold: -1 } },
            { $limit: 10 }
        ]);
        let trendingProducts = [];
        if (trendingQuery.length > 0) {
            const productIds = trendingQuery.map(t => t._id);
            // Fetch product full details
            trendingProducts = await Product_1.default.find({ product_id: { $in: productIds } });
        }
        // Fallback if no orders exist yet (for new deployments)
        if (trendingProducts.length === 0) {
            trendingProducts = await Product_1.default.find().limit(10);
        }
        res.json(trendingProducts);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching trending products', error });
    }
};
exports.getTrendingProducts = getTrendingProducts;
const getRandomProducts = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        // Use MongoDB $sample for true random selection
        const randomProducts = await Product_1.default.aggregate([
            { $sample: { size: limit } }
        ]);
        res.json(randomProducts);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching random products', error });
    }
};
exports.getRandomProducts = getRandomProducts;
const getProductById = async (req, res) => {
    try {
        const product = await Product_1.default.findById(req.params.id);
        if (!product) {
            res.status(404).json({ message: 'Product not found' });
            return;
        }
        res.json(product);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching product', error });
    }
};
exports.getProductById = getProductById;
// Seed endpoint for demo purposes
const seedProducts = async (req, res) => {
    try {
        const sampleProducts = [
            {
                product_category_name: 'health_beauty',
                price: 29.90,
                description: 'Anti-aging cream with natural extracts.',
                imageUrl: 'https://placehold.co/300x300?text=Cream',
                stock: 100
            },
            {
                product_category_name: 'computers_accessories',
                price: 159.00,
                description: 'Wireless mechanical keyboard.',
                imageUrl: 'https://placehold.co/300x300?text=Keyboard',
                stock: 50
            },
            {
                product_category_name: 'bed_bath_table',
                price: 89.90,
                description: 'Luxury cotton bath towel set.',
                imageUrl: 'https://placehold.co/300x300?text=Towels',
                stock: 200
            }
        ];
        await Product_1.default.insertMany(sampleProducts);
        res.json({ message: 'Products seeded' });
    }
    catch (error) {
        res.status(500).json({ message: 'Error seeding products', error });
    }
};
exports.seedProducts = seedProducts;
