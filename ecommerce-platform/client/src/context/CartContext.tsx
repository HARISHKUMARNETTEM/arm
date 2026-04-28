import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

// Define the shape of a cart item
export interface CartItem {
    _id: string;
    description: string; // Using description as name based on Olist schema match
    price: number;
    imageUrl: string;
    quantity: number;
}

interface CartContextType {
    items: CartItem[];
    addToCart: (product: any) => void;
    removeFromCart: (productId: string) => void;
    updateQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    cartTotal: number;
    cartCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [items, setItems] = useState<CartItem[]>([]);
    const { isAuthenticated } = useAuth(); // We need to know if user is logged in

    const fetchCart = async () => {
        if (!isAuthenticated) {
            setItems([]);
            return;
        }
        try {
            const res = await api.get('/cart');
            setItems(res.data);
        } catch (err) {
            console.error("Failed to fetch cart", err);
        }
    };

    useEffect(() => {
        fetchCart();
    }, [isAuthenticated]);

    const addToCart = async (product: any) => {
        if (!isAuthenticated) {
            alert("Please login to add items to cart");
            // Optional: Redirect to login
            return;
        }
        try {
            const res = await api.post('/cart', { productId: product._id, quantity: 1 });
            setItems(res.data);
        } catch (err) {
            console.error("Failed to add to cart", err);
        }
    };

    const removeFromCart = async (productId: string) => {
        try {
            await api.delete(`/cart/${productId}`);
            // Optimistic update or refetch
            setItems(prev => prev.filter(item => item._id !== productId));
        } catch (err) {
            console.error("Failed to remove from cart", err);
        }
    };

    const updateQuantity = async (productId: string, quantity: number) => {
        if (quantity < 1) return;
        // For now, simpler to just add/remove. 
        // Ideally backend supports 'update'. 
        // We can reuse 'add' with diff? Or just implement update endpoint.
        // MVP: Let's just handle add (increment) locally optimization or API call
        // Actually, 'add' updates quantity in our backend logic.
        // To decrement, we might need a specific endpoint or negative add?
        // Let's implement full API sync later if critical. For now, we will just use 'add' logic carefully
        // Backend `addToCart` increments. We don't have 'set'.
        // Let's stick to simple add/remove for MVP or we'll complicate it.
        // Actually, let's just make `addToCart` handle +/- if we change backend or just ignore updates for now
        // Wait, the UI expects updateQuantity.
        // But reducing? 
        // I'll skip complex quantity updates for this exact moment to ensure stability, 
        // or just re-fetch.
        try {
            const res = await api.put(`/cart/${productId}`, { quantity });
            setItems(res.data);
        } catch (err) {
            console.error("Failed to update cart item quantity", err);
        }
    };

    const clearCart = async () => {
        try {
            await api.delete('/cart/clear');
        } catch (err) {
            console.error("Failed to clear cart on server", err);
        }
        setItems([]);
    };

    const cartTotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) throw new Error('useCart must be used within a CartProvider');
    return context;
};
