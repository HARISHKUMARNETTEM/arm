"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const order_controller_1 = require("../controllers/order.controller");
const router = (0, express_1.Router)();
router.post('/', order_controller_1.createOrder);
router.get('/', order_controller_1.getAllOrders); // Type assertion if needed due to express types
router.get('/user/:customerId', order_controller_1.getOrdersByCustomer);
exports.default = router;
