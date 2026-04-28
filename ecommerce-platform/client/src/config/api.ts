/**
 * API Configuration
 * Centralized API endpoints and URLs
 */

// Base URLs from environment variables
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const ML_SERVICE_URL = import.meta.env.VITE_ML_SERVICE_URL || 'http://localhost:5001';

// API Endpoints
export const API_ENDPOINTS = {
    auth: {
        login: `${API_URL}/api/auth/login`,
        register: `${API_URL}/api/auth/register`,
        logout: `${API_URL}/api/auth/logout`,
    },
    admin: {
        users: `${API_URL}/api/admin/users`,
        predict: (userId: string) => `${API_URL}/api/admin/predict/${userId}`,
    },
    products: {
        list: `${API_URL}/api/products`,
        details: (id: string) => `${API_URL}/api/products/${id}`,
        reviews: (id: string) => `${API_URL}/api/products/${id}/reviews`,
    },
    orders: {
        list: `${API_URL}/api/orders`,
        create: `${API_URL}/api/orders`,
        details: (id: string) => `${API_URL}/api/orders/${id}`,
    },
    cart: {
        get: `${API_URL}/api/cart`,
        add: `${API_URL}/api/cart`,
        update: `${API_URL}/api/cart`,
        remove: (productId: string) => `${API_URL}/api/cart/${productId}`,
        clear: `${API_URL}/api/cart/clear`,
    },
    reviews: {
        create: `${API_URL}/api/reviews`,
    },
};

// Helper function to build URL with query params
export const buildUrl = (baseUrl: string, params?: Record<string, string | number>) => {
    if (!params) return baseUrl;

    const queryString = Object.entries(params)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');

    return `${baseUrl}?${queryString}`;
};
