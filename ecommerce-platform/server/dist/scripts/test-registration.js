"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const mongoose_1 = __importDefault(require("mongoose"));
const User_1 = __importDefault(require("../models/User"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';
async function testRegistration() {
    try {
        const testUser = {
            email: `test_addr_${Date.now()}@example.com`,
            password: 'password123',
            name: 'Test Address User',
            customer_city: 'Sao Paulo',
            customer_state: 'SP',
            customer_zip_code_prefix: 12345
        };
        console.log('Registering user:', testUser.email);
        const response = await axios_1.default.post('http://localhost:5000/api/auth/register', testUser);
        console.log('Registration Response:', response.status, response.data.message);
        // Verify in DB
        await mongoose_1.default.connect(MONGODB_URI);
        const user = await User_1.default.findOne({ email: testUser.email });
        if (user && user.customer_state === 'SP' && user.customer_zip_code_prefix === 12345) {
            console.log('SUCCESS: User saved with correct address details:', {
                state: user.customer_state,
                city: user.customer_city,
                zip: user.customer_zip_code_prefix
            });
        }
        else {
            console.error('FAILURE: User not saved correctly or address missing.', user);
        }
    }
    catch (error) {
        console.error('Test failed:', error.response ? error.response.data : error.message);
    }
    finally {
        await mongoose_1.default.disconnect();
    }
}
testRegistration();
