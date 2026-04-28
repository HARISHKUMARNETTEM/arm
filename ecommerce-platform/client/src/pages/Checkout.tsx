import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Checkout: React.FC = () => {
    const { items, cartTotal, clearCart } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    if (items.length === 0) {
        return (
            <div className="page-fade-in container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛒</div>
                <h2 style={{ fontSize: '1.5rem', color: '#475569' }}>Your cart is empty</h2>
                <p style={{ color: '#94a3b8', marginTop: '0.5rem' }}>Add some items before checking out.</p>
            </div>
        );
    }

    const handlePlaceOrder = async () => {
        if (!user) {
            alert('Please login to checkout');
            navigate('/login');
            return;
        }

        setLoading(true);
        try {
            const orderItems = items.map(item => ({
                product_id: item._id,
                price: item.price,
                quantity: item.quantity
            }));

            const response = await axios.post('http://localhost:5000/api/orders', {
                customer_id: user.customer_id || user._id,
                items: orderItems,
                total_amount: cartTotal
            });

            await clearCart();
            const deliveryDate = response.data.order.order_estimated_delivery_date;
            const formattedDate = new Date(deliveryDate).toLocaleDateString();
            alert(`Order placed successfully! Estimated delivery: ${formattedDate}`);
            navigate('/my-orders');
        } catch (error) {
            console.error('Checkout error:', error);
            alert('Failed to place order.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-fade-in" style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                padding: '3rem 2rem',
                color: 'white',
                marginBottom: '2rem'
            }}>
                <div className="container">
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: "'Outfit', 'Inter', sans-serif", marginBottom: '0.5rem' }}>Checkout</h1>
                    <p style={{ opacity: 0.7, fontSize: '1rem' }}>Review your order and complete purchase</p>
                </div>
            </div>

            <div className="container" style={{ padding: '0 1.5rem 3rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2.5rem' }}>

                    {/* Shipping Information */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.1rem' }}>📦</div>
                            <h2 style={{ fontSize: '1.3rem', margin: 0, fontFamily: "'Outfit', sans-serif" }}>Shipping Information</h2>
                        </div>
                        <div style={{
                            padding: '2rem',
                            background: 'white',
                            borderRadius: '16px',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                            border: '1px solid #e2e8f0'
                        }}>
                            <div style={{ display: 'grid', gap: '1.25rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <span style={{ fontSize: '1.2rem' }}>👤</span>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Name</div>
                                        <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '1.05rem' }}>{user?.name || 'Guest'}</div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <span style={{ fontSize: '1.2rem' }}>✉️</span>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Email</div>
                                        <div style={{ fontWeight: 500, color: '#334155' }}>{user?.email || 'Not provided'}</div>
                                    </div>
                                </div>
                                <div style={{ height: '1px', background: '#f1f5f9' }}></div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <span style={{ fontSize: '1.2rem' }}>📍</span>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Shipping Address</div>
                                        <div style={{ fontWeight: 500, color: '#334155' }}>
                                            {user?.customer_city && user?.customer_state ? (
                                                <>
                                                    {user.customer_city}, {user.customer_state}
                                                    {user.customer_zip_code_prefix ? ` - ${user.customer_zip_code_prefix}` : ''}
                                                </>
                                            ) : (
                                                <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Address not provided during registration</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.1rem' }}>🧾</div>
                            <h2 style={{ fontSize: '1.3rem', margin: 0, fontFamily: "'Outfit', sans-serif" }}>Order Summary</h2>
                        </div>
                        <div style={{
                            padding: '2rem',
                            background: 'white',
                            borderRadius: '16px',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                            border: '1px solid #e2e8f0'
                        }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                                {items.map(item => (
                                    <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <img src={item.imageUrl} alt="" style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #f1f5f9' }} />
                                            <div>
                                                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#1e293b', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {item.description}
                                                </div>
                                                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Qty: {item.quantity}</div>
                                            </div>
                                        </div>
                                        <span style={{ fontWeight: 600, color: '#1e293b' }}>${(item.price * item.quantity).toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>

                            <div style={{ height: '1px', background: '#e2e8f0', margin: '1rem 0' }}></div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <span style={{ color: '#64748b' }}>Subtotal</span>
                                <span style={{ fontWeight: 500 }}>${cartTotal.toFixed(2)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ color: '#64748b' }}>Shipping</span>
                                <span style={{ fontWeight: 500, color: '#10b981' }}>Free</span>
                            </div>

                            <div style={{ height: '1px', background: '#e2e8f0', margin: '1rem 0' }}></div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', fontSize: '1.25rem', fontWeight: 700 }}>
                                <span>Total</span>
                                <span>${cartTotal.toFixed(2)}</span>
                            </div>

                            <button
                                onClick={handlePlaceOrder}
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    background: loading ? '#94a3b8' : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontSize: '1.05rem',
                                    fontWeight: 700,
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.3s ease',
                                    boxShadow: loading ? 'none' : '0 4px 12px rgba(15, 23, 42, 0.2)',
                                    fontFamily: "'Outfit', 'Inter', sans-serif"
                                }}
                            >
                                {loading ? '⏳ Processing...' : '🛍️ Place Order'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
