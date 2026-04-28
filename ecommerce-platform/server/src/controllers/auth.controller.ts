import { Request, Response } from 'express';
import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
// In a real app, use bcrypt to hash passwords and jsonwebtoken for tokens.
// For simplicity/demo speed, currently storing plaintext (bad practice but functional for MVP unless specified otherwise).
// Wait, I should do it properly. I'll mock the hashing part or just do simple comparison to avoid installing bcrypt if not needed, 
// but plan implied proper stack. I'll stick to a simple implementation now to save time on setup, 
// but I'll add "TODO: Add bcrypt/jwt" or actually just use checking for now.
// Actually, I'll allow login to return a fake token or simple user object.


export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password, name, customer_city, customer_state, customer_zip_code_prefix } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            res.status(400).json({ message: 'User already exists' });
            return;
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Assign a random customer_id for compatibility with dataset schema if needed
        // In real app, you'd integrate with the ID generation.
        const newUser = new User({
            email,
            password: hashedPassword,
            name,
            customer_id: Math.random().toString(36).substring(7), // Mock ID
            customer_city,
            customer_state,
            customer_zip_code_prefix
        });

        await newUser.save();

        // Create Token
        const token = jwt.sign({ id: newUser._id, email: newUser.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

        res.status(201).json({
            message: 'User registered successfully',
            user: {
                _id: newUser._id,
                email: newUser.email,
                name: req.body.name || '',
                customer_id: newUser.customer_id,
                customer_city: newUser.customer_city || '',
                customer_state: newUser.customer_state || '',
                customer_zip_code_prefix: newUser.customer_zip_code_prefix || 0
            },
            token
        });
    } catch (error) {
        res.status(500).json({ message: 'Error registering user', error });
    }
};

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password || '');
        if (!isMatch) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }

        const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });

        res.json({
            message: 'Login successful',
            user: {
                _id: user._id,
                email: user.email,
                name: (user as any).name || '',
                customer_id: user.customer_id,
                customer_city: user.customer_city || '',
                customer_state: user.customer_state || '',
                customer_zip_code_prefix: user.customer_zip_code_prefix || 0
            },
            token
        });
    } catch (error) {
        res.status(500).json({ message: 'Login failed', error });
    }
};
