import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import './index.css';

import Shop from './pages/Shop';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';

// Placeholders for other pages
import Cart from './pages/Cart';



import { CartProvider } from './context/CartContext';

import { AuthProvider } from './context/AuthContext';

import Register from './pages/Register';
import ProductDetails from './pages/ProductDetails';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <main style={{ flex: 1, padding: '2rem 0' }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/product/:id" element={<ProductDetails />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/my-orders" element={<MyOrders />} />
                <Route path="/admin" element={<AdminDashboard />} />
              </Routes>
            </main>
            <footer style={{ textAlign: 'center', padding: '2rem', background: '#f1f5f9' }}>
              &copy; {new Date().getFullYear()} Arc. All rights reserved.
            </footer>
          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
