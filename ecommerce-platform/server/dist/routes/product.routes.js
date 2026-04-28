"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const product_controller_1 = require("../controllers/product.controller");
const router = (0, express_1.Router)();
router.get('/trending', product_controller_1.getTrendingProducts);
router.get('/random', product_controller_1.getRandomProducts);
router.get('/recommend/:userId', product_controller_1.getPersonalizedRecommendations);
router.get('/', product_controller_1.getProducts);
router.get('/seed', product_controller_1.seedProducts); // Temp route for seeding
router.get('/:id', product_controller_1.getProductById);
exports.default = router;
