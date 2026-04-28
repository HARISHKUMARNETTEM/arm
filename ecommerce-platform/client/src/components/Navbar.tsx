import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const Navbar: React.FC = () => {
    const { cartCount } = useCart();
    const { isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navStyle: React.CSSProperties = {
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        padding: '1rem 0'
    };

    const linkStyle: React.CSSProperties = {
        textDecoration: 'none',
        color: 'var(--text-primary)',
        fontWeight: 500,
        fontSize: '0.95rem',
        transition: 'color 0.2s'
    };

    return (
        <nav style={navStyle}>
            <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Link to="/" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-color)', letterSpacing: '-0.025em' }}>
                    Arc
                </Link>

                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                    <Link to="/" style={linkStyle}>Home</Link>
                    <Link to="/shop" style={linkStyle}>Shop</Link>
                    {isAuthenticated && <Link to="/my-orders" style={linkStyle}>Orders</Link>}

                    <Link to="/cart" style={{ ...linkStyle, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>Cart</span>
                        {cartCount > 0 && (
                            <span style={{
                                background: 'var(--accent-color)',
                                color: 'white',
                                borderRadius: '9999px',
                                padding: '0.1rem 0.5rem',
                                fontSize: '0.75rem',
                                fontWeight: 700
                            }}>
                                {cartCount}
                            </span>
                        )}
                    </Link>

                    {isAuthenticated ? (
                        <button
                            onClick={handleLogout}
                            style={{
                                background: 'transparent',
                                border: '1px solid var(--secondary-color)',
                                padding: '0.5rem 1rem',
                                borderRadius: 'var(--radius-md)',
                                color: 'var(--text-primary)',
                                transition: 'all 0.2s'
                            }}
                        >
                            Logout
                        </button>
                    ) : (
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Link to="/login" style={{
                                color: 'var(--text-primary)',
                                padding: '0.5rem 1rem',
                                fontWeight: 600
                            }}>Login</Link>
                            <Link to="/register" style={{
                                backgroundColor: 'var(--primary-color)',
                                color: 'white',
                                padding: '0.5rem 1.25rem',
                                borderRadius: 'var(--radius-md)',
                                fontWeight: 600,
                                boxShadow: 'var(--shadow-md)'
                            }}>Get Started</Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
