import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';
import type { User, ChurnPrediction } from '../types';

// Define Order type locally or import if available
interface OrderItem {
    product_id: string;
    quantity: number;
    price: number;
}

interface Order {
    order_id: string;
    customer_id: string;
    order_status: string;
    total_amount: number;
    order_purchase_timestamp: string;
    items: OrderItem[];
}

const AdminDashboard: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [predicting, setPredicting] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'orders'>('overview');
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setError(null);
            const [usersRes, ordersRes] = await Promise.all([
                axios.get<User[]>(API_ENDPOINTS.admin.users),
                axios.get<Order[]>('http://localhost:5000/api/orders') // Using direct URL as API_ENDPOINTS might not have it
            ]);
            setUsers(usersRes.data);
            setOrders(ordersRes.data);
        } catch (error) {
            console.error('Error fetching admin data:', error);
            setError('Failed to load dashboard data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // We need to run auto-predictions once after initial load.
    // We can use a ref to track if we've run it.
    const hasRunAutoChurn = React.useRef(false);

    useEffect(() => {
        if (!loading && users.length > 0 && !hasRunAutoChurn.current) {
            hasRunAutoChurn.current = true;
            runAutoPredictions(users);
        }
    }, [loading, users]);


    const runAutoPredictions = async (currentUsers: User[]) => {
        // Filter users who might need prediction (e.g., missing risk level)
        // Or just run for everyone as requested "automatically run".
        // We will perform this quietly without alerts.

        for (const user of currentUsers) {
            if (!user.churn_risk_level || !user.churn_confidence) {
                try {
                    await axios.post<ChurnPrediction>(API_ENDPOINTS.admin.predict(user._id));
                } catch (e) {
                    console.error(`Auto-churn failed for user ${user._id}`, e);
                }
            }
        }
        // After running for all missing, re-fetch to update UI
        const usersRes = await axios.get<User[]>(API_ENDPOINTS.admin.users);
        setUsers(usersRes.data);
    };

    const handlePredict = async (userId: string) => {
        setPredicting(userId);
        setError(null);

        try {
            const response = await axios.post<ChurnPrediction>(
                API_ENDPOINTS.admin.predict(userId)
            );

            // Refresh users to show new status
            const usersRes = await axios.get<User[]>(API_ENDPOINTS.admin.users);
            setUsers(usersRes.data);

            alert(
                `Prediction Complete!\n\n` +
                `Risk Level: ${response.data.risk_level}\n` +
                `Confidence: ${response.data.confidence_score.toFixed(2)}%\n\n` +
                `${response.data.recommendation}`
            );
        } catch (error) {
            console.error('Prediction error:', error);
            alert('Failed to run prediction. Ensure ML service is running.');
        } finally {
            setPredicting(null);
        }
    };

    const getRiskColor = (riskLevel?: string) => {
        switch (riskLevel) {
            case 'High': return { background: '#fee2e2', color: '#dc2626' };
            case 'Medium': return { background: '#ffedd5', color: '#c2410c' };
            case 'Low': return { background: '#dcfce7', color: '#15803d' };
            default: return { background: '#f1f5f9', color: '#64748b' };
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'delivered': return { background: '#dcfce7', color: '#15803d' };
            case 'shipped': return { background: '#e0f2fe', color: '#0369a1' };
            case 'processing': return { background: '#fef9c3', color: '#854d0e' };
            case 'canceled': return { background: '#fee2e2', color: '#dc2626' };
            default: return { background: '#f1f5f9', color: '#64748b' };
        }
    };

    // Stats
    const totalRevenue = orders.reduce((sum, order) => sum + order.total_amount, 0);
    const totalOrders = orders.length;
    const totalUsers = users.length;
    const highRiskUsers = users.filter(u => u.churn_risk_level === 'High').length;

    if (loading) return <div className="container" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Dashboard...</div>;

    return (
        <div className="container" style={{ padding: '2rem 1rem' }}>
            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ marginBottom: '0.5rem', fontSize: '2rem' }}>Admin Dashboard</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Overview of sales, users, and churn predictions</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        onClick={() => setActiveTab('overview')}
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: activeTab === 'overview' ? 'var(--primary-color)' : 'white',
                            color: activeTab === 'overview' ? 'white' : 'var(--text-primary)',
                            border: '1px solid #e2e8f0'
                        }}
                    >
                        Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('users')}
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: activeTab === 'users' ? 'var(--primary-color)' : 'white',
                            color: activeTab === 'users' ? 'white' : 'var(--text-primary)',
                            border: '1px solid #e2e8f0'
                        }}
                    >
                        Users & Churn
                    </button>
                    <button
                        onClick={() => setActiveTab('orders')}
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: activeTab === 'orders' ? 'var(--primary-color)' : 'white',
                            color: activeTab === 'orders' ? 'white' : 'var(--text-primary)',
                            border: '1px solid #e2e8f0'
                        }}
                    >
                        Orders
                    </button>
                </div>
            </div>

            {error && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>{error}</div>}

            {activeTab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                    <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid #e2e8f0' }}>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Revenue</div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)', marginTop: '0.5rem' }}>${totalRevenue.toFixed(2)}</div>
                    </div>
                    <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid #e2e8f0' }}>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Orders</div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)', marginTop: '0.5rem' }}>{totalOrders}</div>
                    </div>
                    <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid #e2e8f0' }}>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Users</div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)', marginTop: '0.5rem' }}>{totalUsers}</div>
                    </div>
                    <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid #e2e8f0' }}>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, textTransform: 'uppercase' }}>High Risk Users</div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, color: '#dc2626', marginTop: '0.5rem' }}>{highRiskUsers}</div>
                    </div>
                </div>
            )}

            {(activeTab === 'overview' || activeTab === 'users') && (
                <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', overflow: 'hidden', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: 0 }}>User Management & Churn Prediction</h2>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#f8fafc' }}>
                                <tr>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Customer ID</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Email</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Churn Risk</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Confidence</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user._id} style={{ borderTop: '1px solid #e2e8f0' }}>
                                        <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{user.customer_id?.substring(0, 8)}...</td>
                                        <td style={{ padding: '1rem' }}>{user.email}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{ ...getRiskColor(user.churn_risk_level), padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.875rem', fontWeight: 600 }}>
                                                {user.churn_risk_level || 'N/A'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem' }}>{user.churn_confidence ? `${user.churn_confidence.toFixed(1)}%` : '-'}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <button
                                                onClick={() => handlePredict(user._id)}
                                                disabled={predicting === user._id}
                                                style={{
                                                    padding: '0.4rem 0.8rem',
                                                    background: 'var(--accent-color)',
                                                    color: 'white',
                                                    borderRadius: 'var(--radius-md)',
                                                    fontSize: '0.875rem',
                                                    opacity: predicting === user._id ? 0.7 : 1
                                                }}
                                            >
                                                {predicting === user._id ? 'Analyzing...' : 'Run ML'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {(activeTab === 'overview' || activeTab === 'orders') && (
                <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: 0 }}>Recent Orders</h2>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#f8fafc' }}>
                                <tr>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Order ID</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Date</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Items</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Total</th>
                                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map(order => (
                                    <tr key={order.order_id} style={{ borderTop: '1px solid #e2e8f0' }}>
                                        <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{order.order_id.substring(0, 8)}...</td>
                                        <td style={{ padding: '1rem' }}>{new Date(order.order_purchase_timestamp).toLocaleDateString()}</td>
                                        <td style={{ padding: '1rem' }}>{order.items.length} items</td>
                                        <td style={{ padding: '1rem', fontWeight: 600 }}>${order.total_amount.toFixed(2)}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{ ...getStatusColor(order.order_status), padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.875rem', fontWeight: 600, textTransform: 'capitalize' }}>
                                                {order.order_status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
