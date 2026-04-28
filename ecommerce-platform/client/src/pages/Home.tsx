import React, { useEffect, useState } from 'react';
import axios from 'axios';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';

interface Product {
    _id: string;
    product_category_name: string;
    price: number;
    description: string;
    imageUrl: string;
}

const FEED_CACHE_KEY = 'arc_discover_feed';

const Home: React.FC = () => {
    const { user } = useAuth();
    const [discover, setDiscover] = useState<Product[]>([]);
    const [loadingDiscover, setLoadingDiscover] = useState(true);

    useEffect(() => {
        const fetchDiscover = async () => {
            setLoadingDiscover(true);
            try {
                // If logged in, fetch ML recommendations
                if (user && user.customer_id) {
                    const response = await axios.get(`http://localhost:5000/api/products/recommend/${user.customer_id}?seed=${Math.random()}`);
                    // Fallback to random if products array is somehow empty
                    if (response.data && response.data.products && response.data.products.length > 0) {
                        setDiscover(response.data.products);
                    } else {
                        const fallbackResponse = await axios.get(`http://localhost:5000/api/products/random?limit=10&seed=${Math.random()}`);
                        setDiscover(fallbackResponse.data);
                    }
                } else {
                    // Guest user: Fetch popular / random products
                    const response = await axios.get(`http://localhost:5000/api/products/random?limit=10&seed=${Math.random()}`);
                    setDiscover(response.data);
                }
            } catch (error) {
                console.error('Error fetching discover products:', error);
            } finally {
                setLoadingDiscover(false);
            }
        };

        fetchDiscover();
    }, [user]);

    return (
        <div className="home-page" style={{ backgroundColor: '#f8fafc', minHeight: '100vh', paddingBottom: '4rem' }}>
            {/* Hero Section */}
            <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
                color: 'white',
                padding: '6rem 2rem 5rem',
                textAlign: 'center',
                marginBottom: '3rem',
                borderRadius: '0 0 40px 40px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    top: '-50%',
                    left: '-10%',
                    width: '50%',
                    height: '200%',
                    background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
                    transform: 'rotate(15deg)'
                }}></div>
                <div style={{
                    position: 'absolute',
                    bottom: '-30%',
                    right: '-5%',
                    width: '40%',
                    height: '160%',
                    background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)',
                    transform: 'rotate(-10deg)'
                }}></div>
                <h1 style={{ 
                    fontSize: '4.5rem', 
                    marginBottom: '1.5rem', 
                    color: 'white',
                    fontFamily: "'Outfit', 'Inter', sans-serif",
                    letterSpacing: '-0.03em',
                    fontWeight: 800,
                    textShadow: '0 4px 6px rgba(0,0,0,0.15)',
                    position: 'relative',
                    zIndex: 1
                }}>Arc</h1>
                <p style={{ 
                    fontSize: '1.35rem', 
                    opacity: 0.85, 
                    maxWidth: '650px', 
                    margin: '0 auto',
                    lineHeight: 1.6,
                    fontWeight: 300,
                    position: 'relative',
                    zIndex: 1
                }}>
                    Your smart shopping companion — handpicked picks, powered by AI.
                </p>
            </div>

            <div className="container" style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 2rem' }}>

                {/* Discover Section (Random - shown to all users) */}
                <div style={{ marginBottom: '4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                        <div style={{ padding: '0.8rem', backgroundColor: '#dcfce7', borderRadius: '12px', color: '#16a34a' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                        </div>
                        <div>
                            <h2 style={{ fontSize: '2rem', margin: 0, fontFamily: "'Outfit', 'Inter', sans-serif", color: '#0f172a' }}>
                                Discover Something New
                            </h2>
                            <p style={{ color: '#64748b', margin: '0.2rem 0 0 0', fontSize: '1rem' }}>Fresh picks from across our catalog.</p>
                        </div>
                    </div>
                    
                    {loadingDiscover ? (
                        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                            Loading discoveries...
                        </div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                            gap: '2.5rem',
                            paddingBottom: '4rem'
                        }}>
                            {discover.length > 0 ? discover.map(product => (
                                <ProductCard key={product._id} product={product} />
                            )) : <p>No items available right now.</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Home;
