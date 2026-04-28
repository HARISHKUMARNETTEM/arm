import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

interface Product {
    _id: string;
    product_id: string;
    product_category_name: string;
    price: number;
    description: string;
    imageUrl: string;
    stock: number;
}

interface Review {
    review_id: string;
    review_score: number;
    review_comment_message: string;
    review_creation_date: string;
    automated_response?: string;
    review_answer_timestamp?: string;
    response_sentiment?: string;
}

const ProductDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const [product, setProduct] = useState<Product | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const { addToCart } = useCart();

    // Review form state
    const [canReview, setCanReview] = useState(false);
    const [deliveredOrderId, setDeliveredOrderId] = useState<string | null>(null);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Poll for AI responses
    useEffect(() => {
        let interval: NodeJS.Timeout;
        const pendingReviews = reviews.some(r => 
            !r.automated_response && 
            new Date(r.review_creation_date).getTime() > Date.now() - 120000 // Only poll if created in last 2 mins
        );

        if (pendingReviews && product) {
            interval = setInterval(async () => {
                try {
                    const reviewRes = await axios.get(`http://localhost:5000/api/reviews/product/${product._id}`);
                    setReviews(reviewRes.data);
                } catch (e) {
                    console.error('Error polling reviews');
                }
            }, 5000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [reviews, product]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const productRes = await axios.get(`http://localhost:5000/api/products/${id}`);
                setProduct(productRes.data);

                if (productRes.data) {
                    const reviewRes = await axios.get(`http://localhost:5000/api/reviews/product/${productRes.data._id}`);
                    setReviews(reviewRes.data);
                }

                if (user && user.customer_id) {
                    const ordersRes = await axios.get(`http://localhost:5000/api/orders/user/${user.customer_id}`);
                    const orders = ordersRes.data;

                    const deliveredOrder = orders.find((order: any) =>
                        order.order_status === 'delivered' &&
                        order.items.some((item: any) => item.product_id === productRes.data._id)
                    );

                    if (deliveredOrder) {
                        setCanReview(true);
                        setDeliveredOrderId(deliveredOrder.order_id);
                    }
                }

            } catch (error) {
                console.error('Error fetching details', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, user]);

    const handleReviewSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!deliveredOrderId || !product) return;

        setSubmitting(true);
        try {
            await axios.post('http://localhost:5000/api/reviews', {
                productId: product._id,
                orderId: deliveredOrderId,
                rating,
                comment,
                title: 'Customer Review' // Adding a title field as it might be required
            });

            alert('Review submitted successfully! 🎉');
            setShowReviewForm(false);
            setComment('');
            setRating(5);

            const reviewRes = await axios.get(`http://localhost:5000/api/reviews/product/${product._id}`);
            setReviews(reviewRes.data);
            setCanReview(false);

        } catch (error: any) {
            console.error('Error submitting review:', error);
            alert(error.response?.data?.message || 'Failed to submit review');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="container" style={{ padding: '2rem' }}>Loading...</div>;
    if (!product) return <div className="container" style={{ padding: '2rem' }}>Product not found</div>;

    return (
        <div className="page-fade-in container" style={{ padding: '4rem 1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 1fr', gap: '4rem', marginBottom: '6rem' }}>
                {/* Image */}
                <div style={{
                    background: 'white',
                    padding: '2rem',
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'var(--shadow-md)',
                    border: '1px solid #e2e8f0'
                }}>
                    <img src={product.imageUrl} alt={product.description} style={{ maxWidth: '100%', maxHeight: '500px', objectFit: 'contain' }} />
                </div>

                {/* Info */}
                <div>
                    <div style={{ textTransform: 'uppercase', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem', letterSpacing: '0.05em', fontWeight: 600 }}>
                        {product.product_category_name}
                    </div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '1.5rem', lineHeight: 1.2, color: 'var(--primary-color)' }}>{product.description}</h1>
                    <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--primary-color)', marginBottom: '2rem' }}>
                        ${product.price.toFixed(2)}
                    </div>

                    <p style={{ lineHeight: 1.8, color: 'var(--text-secondary)', marginBottom: '2.5rem', fontSize: '1.1rem' }}>
                        Experience premium quality with this {product.product_category_name?.replace(/_/g, ' ')} item.
                        Designed with excellence in mind, it offers superior performance and durability.
                        Perfect for your lifestyle needs.
                    </p>

                    <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                        <button
                            onClick={() => addToCart(product)}
                            style={{
                                padding: '1rem 3rem',
                                fontSize: '1.1rem',
                                background: 'var(--primary-color)',
                                color: 'white',
                                border: 'none',
                                borderRadius: 'var(--radius-md)',
                                cursor: 'pointer',
                                fontWeight: 600,
                                transition: 'all 0.2s',
                                boxShadow: 'var(--shadow-md)'
                            }}
                        >
                            Add to Cart
                        </button>

                        {canReview && !showReviewForm && (
                            <button
                                onClick={() => setShowReviewForm(true)}
                                style={{
                                    padding: '1rem 2rem',
                                    fontSize: '1.1rem',
                                    background: 'white',
                                    color: 'var(--primary-color)',
                                    border: '1px solid var(--primary-color)',
                                    borderRadius: 'var(--radius-md)',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    transition: 'all 0.2s',
                                }}
                            >
                                Write a Review
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Review Form */}
            {showReviewForm && (
                <div style={{
                    background: 'white',
                    padding: '3rem',
                    borderRadius: 'var(--radius-lg)',
                    marginBottom: '4rem',
                    boxShadow: 'var(--shadow-lg)',
                    borderTop: '4px solid var(--accent-color)',
                    maxWidth: '800px',
                    margin: '0 auto 4rem auto'
                }}>
                    <h2 style={{ marginBottom: '2rem', textAlign: 'center' }}>Share Your Experience</h2>
                    <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div>
                            <label style={{ fontWeight: 600, marginBottom: '1rem', display: 'block', textAlign: 'center' }}>Rate this product</label>
                            <div style={{ display: 'flex', gap: '1rem', fontSize: '2.5rem', justifyContent: 'center' }}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <span
                                        key={star}
                                        onClick={() => setRating(star)}
                                        style={{
                                            cursor: 'pointer',
                                            color: star <= rating ? '#fbbf24' : '#d1d5db',
                                            transition: 'transform 0.2s',
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.2)'}
                                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                    >
                                        ★
                                    </span>
                                ))}
                            </div>
                            <div style={{ textAlign: 'center', marginTop: '0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                                {rating === 5 ? 'Excellent!' : rating === 4 ? 'Great' : rating === 3 ? 'Average' : 'Not satisfied'}
                            </div>
                        </div>
                        <div>
                            <label style={{ fontWeight: 600, marginBottom: '0.5rem', display: 'block' }}>Your Review</label>
                            <textarea
                                placeholder="What did you like or dislike?"
                                value={comment}
                                onChange={e => setComment(e.target.value)}
                                rows={6}
                                required
                                style={{
                                    padding: '1rem',
                                    borderRadius: 'var(--radius-md)',
                                    border: '1px solid #e2e8f0',
                                    width: '100%',
                                    fontSize: '1rem',
                                    fontFamily: 'inherit',
                                    resize: 'vertical'
                                }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                onClick={() => setShowReviewForm(false)}
                                style={{
                                    padding: '0.75rem 2rem',
                                    background: 'transparent',
                                    color: 'var(--text-secondary)',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontWeight: 600
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    padding: '0.75rem 2.5rem',
                                    background: 'var(--primary-color)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: 'var(--radius-md)',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    fontWeight: 600,
                                    opacity: submitting ? 0.7 : 1
                                }}
                            >
                                {submitting ? 'Submitting...' : 'Post Review'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Reviews Section */}
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '3rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '1rem' }}>
                    Customer Reviews
                    <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginLeft: '1rem', fontWeight: 500 }}>
                        ({reviews.length})
                    </span>
                </h2>

                {reviews.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: 'var(--radius-lg)', border: '1px dashed #cbd5e1' }}>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem' }}>No reviews yet.</p>
                        <p style={{ color: 'var(--text-secondary)' }}>Be the first to share your thoughts!</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        {reviews.map(review => (
                            <div key={review.review_id} style={{
                                background: 'white',
                                padding: '2rem',
                                borderRadius: 'var(--radius-lg)',
                                boxShadow: 'var(--shadow-sm)',
                                border: '1px solid #f1f5f9'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                    <div style={{ color: '#fbbf24', fontSize: '1.25rem', letterSpacing: '0.1em' }}>
                                        {'★'.repeat(review.review_score)}{'☆'.repeat(5 - review.review_score)}
                                    </div>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                        {new Date(review.review_creation_date).toLocaleDateString()}
                                    </div>
                                </div>

                                <p style={{ color: 'var(--text-primary)', lineHeight: 1.7, fontSize: '1.05rem', margin: '0 0 1.5rem 0' }}>
                                    {review.review_comment_message || 'No comment provided.'}
                                </p>

                                {review.automated_response && (
                                    <div style={{
                                        marginTop: '1.5rem',
                                        padding: '1.5rem',
                                        background: review.response_sentiment?.toLowerCase().includes('positive') 
                                            ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' 
                                            : review.response_sentiment?.toLowerCase().includes('negative')
                                                ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)'
                                                : review.response_sentiment?.toLowerCase().includes('mixed')
                                                    ? 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)'
                                                    : 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                                        borderLeft: `4px solid ${
                                            review.response_sentiment?.toLowerCase().includes('positive') ? '#22c55e' :
                                            review.response_sentiment?.toLowerCase().includes('negative') ? '#ef4444' :
                                            review.response_sentiment?.toLowerCase().includes('mixed') ? '#8b5cf6' :
                                            '#0ea5e9'
                                        }`,
                                        borderRadius: '0 1rem 1rem 1rem',
                                        position: 'relative',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                                        transition: 'transform 0.2s ease-in-out',
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <div style={{
                                            fontWeight: 700,
                                            color: review.response_sentiment?.toLowerCase().includes('positive') ? '#166534' :
                                                   review.response_sentiment?.toLowerCase().includes('negative') ? '#991b1b' :
                                                   review.response_sentiment?.toLowerCase().includes('mixed') ? '#5b21b6' :
                                                   '#0284c7',
                                            marginBottom: '0.75rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            fontSize: '0.9rem',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <span style={{ 
                                                    fontSize: '1.2rem',
                                                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                                                }}>✨</span>
                                                <span>AI Support</span>
                                            </div>
                                        </div>
                                        <p style={{ color: '#334155', margin: 0, lineHeight: 1.7, fontSize: '1.05rem' }}>
                                            "{review.automated_response}"
                                        </p>
                                        {!review.automated_response?.toLowerCase().includes('support') && (
                                            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                                                <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', fontWeight: 500 }}>
                                                    Need help? Contact our support team at <a href="mailto:support@arc-store.com" style={{ color: '#0284c7', textDecoration: 'none' }}>support@arc-store.com</a> or call 1-800-ARC-HELP.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProductDetails;
