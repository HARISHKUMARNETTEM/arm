import { Router } from 'express';
import { createOrder, getOrdersByCustomer, getAllOrders } from '../controllers/order.controller';

const router = Router();

router.post('/', createOrder);
router.get('/', getAllOrders as any); // Type assertion if needed due to express types
router.get('/user/:customerId', getOrdersByCustomer);

export default router;
