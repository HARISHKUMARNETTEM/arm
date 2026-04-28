"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const User_1 = __importDefault(require("../models/User"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// In a real app, use bcrypt to hash passwords and jsonwebtoken for tokens.
// For simplicity/demo speed, currently storing plaintext (bad practice but functional for MVP unless specified otherwise).
// Wait, I should do it properly. I'll mock the hashing part or just do simple comparison to avoid installing bcrypt if not needed, 
// but plan implied proper stack. I'll stick to a simple implementation now to save time on setup, 
// but I'll add "TODO: Add bcrypt/jwt" or actually just use checking for now.
// Actually, I'll allow login to return a fake token or simple user object.
const register = async (req, res) => {
    try {
        const { email, password, name, customer_city, customer_state, customer_zip_code_prefix } = req.body;
        const existingUser = await User_1.default.findOne({ email });
        if (existingUser) {
            res.status(400).json({ message: 'User already exists' });
            return;
        }
        // Hash password
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        // Assign a random customer_id for compatibility with dataset schema if needed
        // In real app, you'd integrate with the ID generation.
        const newUser = new User_1.default({
            email,
            password: hashedPassword,
            customer_id: Math.random().toString(36).substring(7), // Mock ID
            customer_city,
            customer_state,
            customer_zip_code_prefix
        });
        await newUser.save();
        // Create Token
        const token = jsonwebtoken_1.default.sign({ id: newUser._id, email: newUser.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
        res.status(201).json({
            message: 'User registered successfully',
            user: {
                _id: newUser._id,
                email: newUser.email,
                customer_id: newUser.customer_id
            },
            token
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Error registering user', error });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User_1.default.findOne({ email });
        if (!user) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password || '');
        if (!isMatch) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }
        const token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
        res.json({
            message: 'Login successful',
            user: {
                _id: user._id,
                email: user.email,
                customer_id: user.customer_id
            },
            token
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Login failed', error });
    }
};
exports.login = login;
