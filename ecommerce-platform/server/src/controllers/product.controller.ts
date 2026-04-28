import { Request, Response } from 'express';
import Product from '../models/Product';
import Order from '../models/Order';
import axios from 'axios';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching products', error });
    }
};

export const getPersonalizedRecommendations = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.params.userId;
        
        // 1. Fetch user's past orders
        const pastOrders = await Order.find({ customer_id: userId });
        
        let pastCategories: string[] = [];
        
        if (pastOrders.length > 0) {
            // Unwind product IDs from orders
            const productIds = pastOrders.flatMap(order => order.items.map(item => item.product_id));
            
            // Get unique categories for these products
            const products = await Product.find({ product_id: { $in: productIds } });
            const categories = new Set(products.map(p => p.product_category_name));
            pastCategories = Array.from(categories);
        }
        
        // 2. Query ML Service
        const mlResponse = await axios.post('http://localhost:5001/recommend', {
            user_id: userId,
            past_categories: pastCategories,
            limit: 10
        });
        
        const recommendedIds = mlResponse.data.recommended_product_ids || [];
        
        // 3. Fetch full product objects
        let recommendations = await Product.find({ product_id: { $in: recommendedIds } });
        
        // ML service might return fewer items or fail to find matches (Cold start)
        if (recommendations.length < 5) {
            const padLen = 10 - recommendations.length;
            const extra = await Product.find({ product_id: { $nin: recommendedIds } }).limit(padLen);
            recommendations = [...recommendations, ...extra];
        }
        
        res.json({
            strategy: mlResponse.data.strategy_used || 'Fallback',
            products: recommendations
        });
        
    } catch (error: any) {
        console.error("Error fetching recommendations, falling back.", error.message);
        // Fallback to latest products
        try {
            const fallbackProducts = await Product.find().limit(10);
            res.json({ strategy: 'Fallback Error', products: fallbackProducts });
        } catch(e) {
            res.status(500).json({ message: 'Error fetching recommendations' });
        }
    }
};

export const getTrendingProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        // Aggregate to find most ordered products
        const trendingQuery = await Order.aggregate([
            { $unwind: "$items" },
            { $group: { _id: "$items.product_id", totalSold: { $sum: "$items.quantity" } } },
            { $sort: { totalSold: -1 } },
            { $limit: 10 }
        ]);

        let trendingProducts: any[] = [];

        if (trendingQuery.length > 0) {
            const productIds = trendingQuery.map(t => t._id);
            // Fetch product full details
            trendingProducts = await Product.find({ product_id: { $in: productIds } });
        }

        // Fallback if no orders exist yet (for new deployments)
        if (trendingProducts.length === 0) {
            trendingProducts = await Product.find().limit(10);
        }

        res.json(trendingProducts);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching trending products', error });
    }
};

export const getRandomProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const limit = parseInt(req.query.limit as string) || 10;
        // Use MongoDB $sample for true random selection
        const randomProducts = await Product.aggregate([
            { $sample: { size: limit } }
        ]);
        res.json(randomProducts);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching random products', error });
    }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            res.status(404).json({ message: 'Product not found' });
            return;
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching product', error });
    }
};

// Seed endpoint for demo purposes
export const seedProducts = async (req: Request, res: Response): Promise<void> => {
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

        await Product.insertMany(sampleProducts);
        res.json({ message: 'Products seeded' });
    } catch (error) {
        res.status(500).json({ message: 'Error seeding products', error });
    }
};
