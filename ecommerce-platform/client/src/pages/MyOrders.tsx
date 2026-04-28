import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

interface OrderItem {
    product_id: string;
    price: number;
    quantity: number;
    _id: string;
    imageUrl?: string;
    description?: string;
}

interface Order {
    order_id: string;
    order_status: string;
    order_purchase_timestamp: string;
    order_estimated_delivery_date?: string;
    order_delivered_customer_date?: string;
    items: OrderItem[];
    total_amount: number;
}

const MyOrders: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'in_progress' | 'completed'>('in_progress');

    // Review state
    const [reviewingItem, setReviewingItem] = useState<{ orderId: string, productId: string } | null>(null);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        const fetchOrders = async () => {
            try {
                const customerId = user.customer_id || user._id;
                const response = await axios.get(`http://localhost:5000/api/orders/user/${customerId}`);
                setOrders(response.data);
            } catch (error) {
                console.error('Error fetching orders:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user, navigate]);

    const handleReviewSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reviewingItem) return;

        try {
            await axios.post('http://localhost:5000/api/reviews', {
                productId: reviewingItem.productId,
                orderId: reviewingItem.orderId,
                rating,
                comment,
                title: 'Review'
            });
            alert('Review submitted successfully!');
            setReviewingItem(null);
            setComment('');
            setRating(5);
        } catch (error: any) {
            console.error('Error submitting review:', error);
            alert(error.response?.data?.message || 'Failed to submit review');
        }
    };

    const inProgressOrders = orders.filter(o => o.order_status !== 'delivered' && o.order_status !== 'cancelled' && o.order_status !== 'returned');
    const completedOrders = orders.filter(o => o.order_status === 'delivered');

    if (loading) return (
        <div className="page-fade-in container" style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
            <p style={{ color: '#64748b' }}>Loading your orders...</p>
        </div>
    );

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
                    <h1 style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: "'Outfit', 'Inter', sans-serif", marginBottom: '0.5rem' }}>My Orders</h1>
                    <p style={{ opacity: 0.7, fontSize: '1rem' }}>{orders.length} order{orders.length !== 1 ? 's' : ''} placed</p>
                </div>
            </div>

            <div className="container" style={{ padding: '0 1.5rem 3rem' }}>
                {/* Tabs */}
                <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    marginBottom: '2rem',
                    background: '#f1f5f9',
                    borderRadius: '12px',
                    padding: '4px',
                    width: 'fit-content'
                }}>
                    <button
                        onClick={() => setActiveTab('in_progress')}
                        style={{
                            padding: '0.75rem 1.5rem',
                            background: activeTab === 'in_progress' ? 'white' : 'transparent',
                            border: 'none',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontWeight: activeTab === 'in_progress' ? 700 : 500,
                            color: activeTab === 'in_progress' ? '#0f172a' : '#64748b',
                            boxShadow: activeTab === 'in_progress' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                            transition: 'all 0.2s',
                            fontSize: '0.95rem'
                        }}
                    >
                        🚚 In Progress ({inProgressOrders.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('completed')}
                        style={{
                            padding: '0.75rem 1.5rem',
                            background: activeTab === 'completed' ? 'white' : 'transparent',
                            border: 'none',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontWeight: activeTab === 'completed' ? 700 : 500,
                            color: activeTab === 'completed' ? '#0f172a' : '#64748b',
                            boxShadow: activeTab === 'completed' ? '0 2px 4px rgba(0,0,0,0.06)' : 'none',
                            transition: 'all 0.2s',
                            fontSize: '0.95rem'
                        }}
                    >
                        ✅ Completed ({completedOrders.length})
                    </button>
                </div>

                {/* Order Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {activeTab === 'in_progress' && (
                        <>
                            {inProgressOrders.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                                    <p style={{ color: '#64748b', fontSize: '1.1rem' }}>No orders in progress.</p>
                                </div>
                            )}
                            {inProgressOrders.map(order => (
                                <div key={order.order_id} style={{
                                    background: 'white',
                                    padding: '1.75rem',
                                    borderRadius: '16px',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                                        <span style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>Order #{order.order_id.substring(0, 8)}</span>
                                        <span style={{
                                            color: '#2563eb',
                                            textTransform: 'capitalize',
                                            background: '#eff6ff',
                                            padding: '0.3rem 0.8rem',
                                            borderRadius: '20px',
                                            fontSize: '0.8rem',
                                            fontWeight: 600
                                        }}>{order.order_status}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '2rem', color: '#64748b', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                        <span><strong>Total:</strong> ${order.total_amount.toFixed(2)}</span>
                                        <span><strong>Est. Delivery:</strong> {order.order_estimated_delivery_date ? new Date(order.order_estimated_delivery_date).toLocaleDateString() : 'Pending'}</span>
                                    </div>
                                    <div style={{ marginTop: '0.5rem' }}>
                                        {order.items.map((item, idx) => (
                                            <Link to={`/product/${item.product_id}`} key={idx} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.75rem', padding: '0.5rem', borderRadius: '10px', transition: 'background 0.2s', cursor: 'pointer' }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                            >
                                                {item.imageUrl && <img src={item.imageUrl} alt="Product" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #f1f5f9' }} />}
                                                <div style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 500 }}>
                                                    {item.description || `Product ID: ${item.product_id}`} <span style={{ color: '#94a3b8' }}>(x{item.quantity})</span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </>
                    )}

                    {activeTab === 'completed' && (
                        <>
                            {completedOrders.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
                                    <p style={{ color: '#64748b', fontSize: '1.1rem' }}>No completed orders yet.</p>
                                </div>
                            )}
                            {completedOrders.map(order => (
                                <div key={order.order_id} style={{
                                    background: 'white',
                                    padding: '1.75rem',
                                    borderRadius: '16px',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                                        <span style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>Order #{order.order_id.substring(0, 8)}</span>
                                        <span style={{
                                            color: '#16a34a',
                                            textTransform: 'capitalize',
                                            background: '#f0fdf4',
                                            padding: '0.3rem 0.8rem',
                                            borderRadius: '20px',
                                            fontSize: '0.8rem',
                                            fontWeight: 600
                                        }}>{order.order_status}</span>
                                    </div>
                                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                        <strong>Delivered on:</strong> {order.order_delivered_customer_date ? new Date(order.order_delivered_customer_date).toLocaleDateString() : 'Unknown'}
                                    </p>

                                    <div style={{ marginTop: '0.5rem' }}>
                                        {order.items.map((item, idx) => (
                                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', padding: '0.5rem', borderRadius: '10px' }}>
                                                <Link to={`/product/${item.product_id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer', flex: 1 }}
                                                    onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                                                    onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                                                >
                                                    {item.imageUrl && <img src={item.imageUrl} alt="Product" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #f1f5f9' }} />}
                                                    <span style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 500 }}>{item.description || `Product ID: ${item.product_id}`}</span>
                                                </Link>
                                                <button
                                                    onClick={() => setReviewingItem({ orderId: order.order_id, productId: item.product_id })}
                                                    style={{
                                                        padding: '0.5rem 1rem',
                                                        fontSize: '0.85rem',
                                                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '10px',
                                                        cursor: 'pointer',
                                                        fontWeight: 600,
                                                        transition: 'all 0.2s',
                                                        boxShadow: '0 2px 4px rgba(102, 126, 234, 0.3)',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                                        e.currentTarget.style.boxShadow = '0 4px 8px rgba(102, 126, 234, 0.4)';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.transform = 'translateY(0)';
                                                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(102, 126, 234, 0.3)';
                                                    }}
                                                >
                                                    ✍️ Write Review
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>
            </div>

            {/* Review Modal */}
            {reviewingItem && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'white',
                        padding: '2.5rem',
                        borderRadius: '20px',
                        minWidth: '440px',
                        maxWidth: '500px',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                        animation: 'fadeIn 0.2s ease'
                    }}>
                        <h2 style={{ marginBottom: '0.5rem', fontFamily: "'Outfit', sans-serif" }}>Write Your Review</h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Share your experience to help other shoppers</p>
                        <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <div>
                                <label style={{ fontWeight: 600, marginBottom: '0.75rem', display: 'block', fontSize: '0.9rem' }}>Rating</label>
                                <div style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                    fontSize: '2rem'
                                }}>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <span
                                            key={star}
                                            onClick={() => setRating(star)}
                                            style={{
                                                cursor: 'pointer',
                                                color: star <= rating ? '#fbbf24' : '#d1d5db',
                                                transition: 'all 0.15s',
                                                userSelect: 'none'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.15)'}
                                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                        >
                                            ★
                                        </span>
                                    ))}
                                    <span style={{ fontSize: '0.9rem', alignSelf: 'center', marginLeft: '0.75rem', color: '#64748b', fontWeight: 500 }}>
                                        {rating === 5 && '⭐ Excellent'}
                                        {rating === 4 && '👍 Good'}
                                        {rating === 3 && '😐 Average'}
                                        {rating === 2 && '👎 Poor'}
                                        {rating === 1 && '😞 Terrible'}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label style={{ fontWeight: 600, marginBottom: '0.5rem', display: 'block', fontSize: '0.9rem' }}>Your Review</label>
                                <textarea
                                    placeholder="Share your experience with this product..."
                                    value={comment}
                                    onChange={e => setComment(e.target.value)}
                                    rows={5}
                                    required
                                    style={{
                                        padding: '0.85rem',
                                        borderRadius: '12px',
                                        border: '1px solid #e2e8f0',
                                        width: '100%',
                                        fontSize: '0.95rem',
                                        resize: 'vertical',
                                        fontFamily: 'inherit',
                                        transition: 'border-color 0.2s'
                                    }}
                                    onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                                    onBlur={e => e.currentTarget.style.borderColor = '#e2e8f0'}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                                <button
                                    type="button"
                                    onClick={() => setReviewingItem(null)}
                                    style={{
                                        padding: '0.75rem 1.5rem',
                                        background: '#f1f5f9',
                                        color: '#475569',
                                        border: 'none',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        transition: 'background 0.2s'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = '#f1f5f9'}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    style={{
                                        padding: '0.75rem 1.5rem',
                                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        transition: 'all 0.2s',
                                        boxShadow: '0 4px 6px rgba(102, 126, 234, 0.3)'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                        e.currentTarget.style.boxShadow = '0 6px 12px rgba(102, 126, 234, 0.4)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 4px 6px rgba(102, 126, 234, 0.3)';
                                    }}
                                >
                                    Submit Review
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyOrders;
