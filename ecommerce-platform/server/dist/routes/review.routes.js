"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const review_controller_1 = require("../controllers/review.controller");
const router = (0, express_1.Router)();
router.get('/product/:productId', review_controller_1.getReviewsByProduct);
router.post('/', review_controller_1.createReview);
exports.default = router;
