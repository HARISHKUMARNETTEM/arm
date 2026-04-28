"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeFromCart = exports.updateCartItem = exports.addToCart = exports.getCart = void 0;
const Cart_1 = __importDefault(require("../models/Cart"));
const getCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        let cart = await Cart_1.default.findOne({ user_id: userId }).populate('items.product_id');
        if (!cart) {
            // Create empty cart if none exists
            cart = await Cart_1.default.create({ user_id: userId, items: [] });
        }
        // Filter out items where product population failed (null product_id)
        const validItems = cart.items.filter((item) => item.product_id);
        // Transform to match frontend expectation (flat list with details)
        const items = validItems.map((item) => ({
            ...item.product_id._doc, // Spread product details (use ._doc if using mongoose document)
            _id: item.product_id._id, // Ensure ID is correct
            quantity: item.quantity,
            price: item.product_id.price || 0 // Default price to 0 if missing
        }));
        res.json(items);
    }
    catch (error) {
        res.status(500).json({ message: 'Error fetching cart', error });
    }
};
exports.getCart = getCart;
const addToCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { productId, quantity } = req.body;
        let cart = await Cart_1.default.findOne({ user_id: userId });
        if (!cart) {
            cart = new Cart_1.default({ user_id: userId, items: [] });
        }
        const itemIndex = cart.items.findIndex((item) => item.product_id.toString() === productId);
        if (itemIndex > -1) {
            // Update quantity
            cart.items[itemIndex].quantity += quantity;
        }
        else {
            // Add new item
            cart.items.push({ product_id: productId, quantity });
        }
        await cart.save();
        // Return updated cart
        // Re-fetch to populate
        const updatedCart = await Cart_1.default.findById(cart._id).populate('items.product_id');
        const items = updatedCart?.items
            .filter((item) => item.product_id)
            .map((item) => ({
            _id: item.product_id._id,
            description: item.product_id.description,
            price: item.product_id.price || 0,
            imageUrl: item.product_id.imageUrl,
            quantity: item.quantity
        })) || [];
        res.json(items);
    }
    catch (error) {
        res.status(500).json({ message: 'Error adding to cart', error });
    }
};
exports.addToCart = addToCart;
const updateCartItem = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { productId } = req.params;
        const { quantity } = req.body;
        const cart = await Cart_1.default.findOne({ user_id: userId });
        if (!cart) {
            res.status(404).json({ message: 'Cart not found' });
            return;
        }
        const itemIndex = cart.items.findIndex((item) => item.product_id.toString() === productId);
        if (itemIndex > -1) {
            if (quantity <= 0) {
                // Remove item if quantity is 0 or less
                cart.items.splice(itemIndex, 1);
            }
            else {
                cart.items[itemIndex].quantity = quantity;
            }
            await cart.save();
            // Return updated cart
            const updatedCart = await Cart_1.default.findById(cart._id).populate('items.product_id');
            const items = updatedCart?.items
                .filter((item) => item.product_id)
                .map((item) => ({
                _id: item.product_id._id,
                description: item.product_id.description,
                price: item.product_id.price || 0,
                imageUrl: item.product_id.imageUrl,
                quantity: item.quantity
            })) || [];
            res.json(items);
        }
        else {
            res.status(404).json({ message: 'Item not found in cart' });
        }
    }
    catch (error) {
        res.status(500).json({ message: 'Error updating cart item', error });
    }
};
exports.updateCartItem = updateCartItem;
const removeFromCart = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { productId } = req.params;
        let cart = await Cart_1.default.findOne({ user_id: userId });
        if (!cart) {
            res.status(404).json({ message: 'Cart not found' });
            return;
        }
        cart.items = cart.items.filter(item => item.product_id.toString() !== productId);
        await cart.save();
        res.json({ message: 'Item removed' });
    }
    catch (error) {
        res.status(500).json({ message: 'Error removing item', error });
    }
};
exports.removeFromCart = removeFromCart;
