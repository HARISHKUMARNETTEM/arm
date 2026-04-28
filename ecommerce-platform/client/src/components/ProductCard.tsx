import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

interface ProductProps {
    _id: string;
    product_category_name: string;
    price: number;
    description: string;
    imageUrl: string;
}

const ProductCard: React.FC<{ product: ProductProps }> = ({ product }) => {
    const { addToCart } = useCart();
    const [isHovered, setIsHovered] = React.useState(false);
    const [imgError, setImgError] = React.useState(false);

    // Category color map for fallback gradient
    const categoryColors: Record<string, string[]> = {
        'health_beauty': ['#f0abfc', '#c084fc'],
        'computers_accessories': ['#60a5fa', '#3b82f6'],
        'housewares': ['#fbbf24', '#f59e0b'],
        'sports_leisure': ['#34d399', '#10b981'],
        'furniture_decor': ['#a78bfa', '#8b5cf6'],
        'auto': ['#64748b', '#475569'],
        'electronics': ['#38bdf8', '#0ea5e9'],
        'fashion_bags_accessories': ['#fb923c', '#f97316'],
        'garden_tools': ['#86efac', '#4ade80'],
        'telephony': ['#a5b4fc', '#818cf8'],
        'watches_gifts': ['#fcd34d', '#eab308'],
        'bed_bath_table': ['#c4b5fd', '#a78bfa'],
        'toys': ['#f9a8d4', '#f472b6'],
        'cool_stuff': ['#67e8f9', '#22d3ee'],
        'stationery': ['#fca5a5', '#f87171'],
        'fashion_male_clothing': ['#93c5fd', '#60a5fa'],
        'fashion_shoes': ['#fdba74', '#fb923c'],
    };

    const getGradient = () => {
        const cat = product.product_category_name?.toLowerCase() || '';
        const colors = categoryColors[cat] || ['#94a3b8', '#64748b'];
        return `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
    };

    return (
        <div
            style={{
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                backdropFilter: 'blur(10px)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: isHovered 
                    ? '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' 
                    : '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: isHovered ? 'translateY(-6px)' : 'translateY(0)',
                border: '1px solid rgba(226, 232, 240, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                position: 'relative'
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block', position: 'relative', overflow: 'hidden' }}>
                <div style={{ height: '260px', overflow: 'hidden', backgroundColor: '#f8fafc', position: 'relative' }}>
                    {imgError ? (
                        <div style={{
                            width: '100%',
                            height: '100%',
                            background: getGradient(),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'column',
                            gap: '0.5rem'
                        }}>
                            <span style={{ fontSize: '2.5rem' }}>🛍️</span>
                            <span style={{ 
                                color: 'white', 
                                fontWeight: 600, 
                                fontSize: '0.85rem',
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                textShadow: '0 1px 3px rgba(0,0,0,0.2)'
                            }}>
                                {product.product_category_name?.replace(/_/g, ' ') || 'Product'}
                            </span>
                        </div>
                    ) : (
                        <img
                            src={product.imageUrl}
                            alt={product.description}
                            onError={() => setImgError(true)}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
                                transform: isHovered ? 'scale(1.08)' : 'scale(1.0)',
                                opacity: isHovered ? 0.95 : 1
                            }}
                        />
                    )}
                    <div style={{
                        position: 'absolute',
                        top: '1rem',
                        left: '1rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                        backdropFilter: 'blur(4px)',
                        padding: '0.4rem 0.8rem',
                        borderRadius: '20px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: 'var(--primary-color)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                    }}>
                        {product.product_category_name?.replace(/_/g, ' ') || 'Exclusive'}
                    </div>
                </div>
                
                <div style={{ padding: '1.5rem 1.25rem 0.5rem' }}>
                    <h3 style={{
                        margin: '0 0 0.75rem 0',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        lineHeight: 1.5,
                        color: 'var(--text-primary)',
                        height: '3.15rem',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        fontFamily: "'Outfit', 'Inter', sans-serif"
                    }}>
                        {product.description}
                    </h3>
                    <div style={{ 
                        fontSize: '1.4rem', 
                        fontWeight: 700, 
                        color: 'var(--primary-color)',
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '0.2rem'
                    }}>
                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>$</span>
                        {product.price.toFixed(2)}
                    </div>
                </div>
            </Link>

            <div style={{ padding: '1rem 1.25rem 1.25rem', marginTop: 'auto' }}>
                <button
                    onClick={() => addToCart(product)}
                    style={{
                        width: '100%',
                        padding: '0.85rem',
                        backgroundColor: isHovered ? 'var(--primary-color)' : '#f1f5f9',
                        color: isHovered ? 'white' : 'var(--primary-color)',
                        borderRadius: '12px',
                        fontWeight: 600,
                        fontSize: '0.95rem',
                        transition: 'all 0.3s ease',
                        border: 'none',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer'
                    }}
                >
                    Add to Cart
                    <span style={{ 
                        transform: isHovered ? 'translateX(4px)' : 'translateX(0)',
                        transition: 'transform 0.3s ease',
                        display: 'inline-block'
                    }}>→</span>
                </button>
            </div>
        </div>
    );
};

export default ProductCard;
