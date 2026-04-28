import React from 'react';
import { useCart } from '../context/CartContext';
import { Link, useNavigate } from 'react-router-dom';

const Cart: React.FC = () => {
    const { items, removeFromCart, updateQuantity, cartTotal } = useCart();
    const navigate = useNavigate();

    if (items.length === 0) {
        return (
            <div className="page-fade-in container" style={{ padding: '6rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛒</div>
                <h2 style={{ fontSize: '2rem', marginBottom: '0.75rem', fontFamily: "'Outfit', sans-serif" }}>Your cart is empty</h2>
                <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '1.05rem' }}>Looks like you haven't added anything yet.</p>
                <Link to="/shop" style={{
                    display: 'inline-block', padding: '0.85rem 2.5rem',
                    background: 'linear-gradient(135deg, #0f172a, #1e293b)',
                    color: 'white', borderRadius: '12px', fontWeight: 600,
                    textDecoration: 'none', fontSize: '1rem',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.2)',
                    transition: 'all 0.3s'
                }}>
                    Start Shopping →
                </Link>
            </div>
        );
    }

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
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: "'Outfit', 'Inter', sans-serif", marginBottom: '0.5rem' }}>Shopping Cart</h1>
                    <p style={{ opacity: 0.7, fontSize: '1rem' }}>{items.length} item{items.length !== 1 ? 's' : ''} in your cart</p>
                </div>
            </div>

            <div className="container" style={{ padding: '0 1.5rem 3rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '2.5rem' }}>
                    {/* Cart Items List */}
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                        overflow: 'hidden',
                        border: '1px solid #e2e8f0'
                    }}>
                        {items.map((item, index) => (
                            <div key={item._id} style={{
                                display: 'flex',
                                padding: '1.5rem',
                                borderBottom: index < items.length - 1 ? '1px solid #f1f5f9' : 'none',
                                gap: '1.5rem',
                                alignItems: 'center',
                                transition: 'background 0.2s'
                            }}
                                onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                                onMouseLeave={e => e.currentTarget.style.background = 'white'}
                            >
                                <Link to={`/product/${item._id}`}>
                                    <img src={item.imageUrl} alt={item.description} style={{
                                        width: '80px', height: '80px', objectFit: 'cover',
                                        borderRadius: '12px', border: '1px solid #f1f5f9'
                                    }} />
                                </Link>

                                <div style={{ flex: 1 }}>
                                    <Link to={`/product/${item._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                        <h3 style={{ fontSize: '1rem', marginBottom: '0.35rem', fontWeight: 600, color: '#1e293b' }}>{item.description}</h3>
                                    </Link>
                                    <div style={{ color: '#6366f1', fontWeight: 700, fontSize: '1.1rem' }}>${item.price.toFixed(2)}</div>
                                </div>

                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    background: '#f8fafc', borderRadius: '10px', padding: '0.25rem'
                                }}>
                                    <button onClick={() => updateQuantity(item._id, item.quantity - 1)} style={{
                                        padding: '0.4rem 0.6rem', border: 'none', background: 'white',
                                        borderRadius: '8px', cursor: 'pointer', fontSize: '1rem',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)', fontWeight: 600
                                    }}>−</button>
                                    <span style={{ width: '2.5rem', textAlign: 'center', fontWeight: 600, fontSize: '1rem' }}>{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item._id, item.quantity + 1)} style={{
                                        padding: '0.4rem 0.6rem', border: 'none', background: 'white',
                                        borderRadius: '8px', cursor: 'pointer', fontSize: '1rem',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)', fontWeight: 600
                                    }}>+</button>
                                </div>

                                <button onClick={() => removeFromCart(item._id)} style={{
                                    background: '#fef2f2', border: 'none', color: '#ef4444',
                                    width: '36px', height: '36px', borderRadius: '10px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    cursor: 'pointer', fontSize: '1.1rem', transition: 'all 0.2s'
                                }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.transform = 'scale(1.05)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.transform = 'scale(1)'; }}
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Order Summary */}
                    <div style={{ height: 'fit-content', position: 'sticky', top: '100px' }}>
                        <div style={{
                            background: 'white',
                            padding: '2rem',
                            borderRadius: '16px',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                            border: '1px solid #e2e8f0'
                        }}>
                            <h2 style={{ fontSize: '1.3rem', marginBottom: '1.75rem', fontFamily: "'Outfit', sans-serif" }}>Order Summary</h2>

                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ color: '#64748b' }}>Subtotal</span>
                                <span style={{ fontWeight: 500 }}>${cartTotal.toFixed(2)}</span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ color: '#64748b' }}>Shipping</span>
                                <span style={{ color: '#10b981', fontWeight: 500 }}>Free</span>
                            </div>

                            <div style={{ height: '1px', background: '#f1f5f9', margin: '1.25rem 0' }}></div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', fontWeight: 700, fontSize: '1.2rem' }}>
                                <span>Total</span>
                                <span>${cartTotal.toFixed(2)}</span>
                            </div>

                            <button
                                onClick={() => navigate('/checkout')}
                                style={{
                                    width: '100%',
                                    padding: '1rem',
                                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                    color: 'white',
                                    borderRadius: '12px',
                                    fontWeight: 700,
                                    fontSize: '1.05rem',
                                    border: 'none',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(15,23,42,0.2)',
                                    transition: 'all 0.3s',
                                    fontFamily: "'Outfit', 'Inter', sans-serif"
                                }}
                            >
                                Proceed to Checkout →
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Cart;
