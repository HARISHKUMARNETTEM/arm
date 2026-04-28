import { Router } from 'express';
import { getProducts, getTrendingProducts, getRandomProducts, getPersonalizedRecommendations, getProductById, seedProducts } from '../controllers/product.controller';

const router = Router();

router.get('/trending', getTrendingProducts);
router.get('/random', getRandomProducts);
router.get('/recommend/:userId', getPersonalizedRecommendations);
router.get('/', getProducts);
router.get('/seed', seedProducts); // Temp route for seeding
router.get('/:id', getProductById);

export default router;
