import { Router } from 'express';
import { getCart, addToCart, removeFromCart, updateCartItem, clearCart } from '../controllers/cart.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// All cart routes require authentication
router.use(authenticateToken);

router.get('/', getCart);
router.post('/', addToCart);
router.delete('/clear', clearCart);
router.put('/:productId', updateCartItem);
router.delete('/:productId', removeFromCart);

export default router;
