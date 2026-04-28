"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const router = (0, express_1.Router)();
router.get('/users', admin_controller_1.getAllUsers);
router.post('/predict/:userId', admin_controller_1.predictChurn);
exports.default = router;
