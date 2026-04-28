"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeatureExtractionService = void 0;
const User_1 = __importDefault(require("../models/User"));
const Order_1 = __importDefault(require("../models/Order"));
const Review_1 = __importDefault(require("../models/Review"));
const Product_1 = __importDefault(require("../models/Product"));
class FeatureExtractionService {
    /**
     * Extract all 49 ML features for a given user
     * Features: 9 behavioral + 27 geographic + 5 temporal + 5 product + 3 review
     * Removed: order_velocity_30d, order_velocity_90d, days_since_first_order, avg_product_weight
     */
    async extractAllFeatures(userId) {
        const user = await User_1.default.findById(userId);
        if (!user)
            throw new Error('User not found');
        const orders = await Order_1.default.find({ customer_id: user.customer_id }).sort({ order_purchase_timestamp: 1 });
        const orderIds = orders.map(o => o.order_id);
        const reviews = await Review_1.default.find({ order_id: { $in: orderIds } });
        // Get all product IDs from orders
        const productIds = orders.flatMap(o => o.items?.map(item => item.product_id) || []);
        const products = await Product_1.default.find({ product_id: { $in: productIds } });
        const behavioral = this.extractBehavioralFeatures(orders, reviews);
        const geographic = this.extractGeographicFeatures(user);
        const temporal = this.extractTemporalFeatures(orders, user);
        const productFeatures = this.extractProductFeatures(orders, products);
        const reviewEngagement = this.extractReviewEngagementFeatures(orders, reviews);
        return {
            ...behavioral,
            ...geographic,
            ...temporal,
            ...productFeatures,
            ...reviewEngagement
        };
    }
    /**
     * Extract behavioral features (9 features)
     * Removed: avg_estimated_duration, total_payment_value, total_freight
     */
    extractBehavioralFeatures(orders, reviews) {
        const total_orders = orders.length;
        let total_revenue = 0;
        let total_items = 0;
        orders.forEach(order => {
            total_revenue += order.total_amount || 0;
            if (order.items && order.items.length > 0) {
                order.items.forEach((item) => {
                    total_items += item.quantity || 1;
                });
            }
        });
        const avg_order_value = total_orders > 0 ? total_revenue / total_orders : 0;
        const avg_items_per_order = total_orders > 0 ? total_items / total_orders : 0;
        // Date calculations - Match Python: last_order - first_order
        const firstOrderDate = orders.length > 0 ? new Date(orders[0].order_purchase_timestamp) : new Date();
        const lastOrderDate = orders.length > 0 ? new Date(orders[orders.length - 1].order_purchase_timestamp) : new Date();
        const lifetime_ms = lastOrderDate.getTime() - firstOrderDate.getTime();
        const customer_lifetime_days = Math.max(0, lifetime_ms / (1000 * 60 * 60 * 24));
        let avg_days_between_orders = 0;
        if (orders.length > 1) {
            let sum_diffs = 0;
            for (let i = 1; i < orders.length; i++) {
                const d1 = new Date(orders[i - 1].order_purchase_timestamp);
                const d2 = new Date(orders[i].order_purchase_timestamp);
                const diff = (d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24);
                sum_diffs += diff;
            }
            avg_days_between_orders = sum_diffs / (orders.length - 1);
        }
        // Review features
        let review_score_sum = 0;
        let min_score = 5;
        if (reviews.length > 0) {
            reviews.forEach(r => {
                review_score_sum += r.review_score;
                if (r.review_score < min_score)
                    min_score = r.review_score;
            });
        }
        else {
            min_score = 0;
        }
        const avg_review_score = reviews.length > 0 ? review_score_sum / reviews.length : 0;
        const min_review_score = reviews.length > 0 ? min_score : 0;
        return {
            total_orders,
            total_revenue,
            avg_order_value,
            customer_lifetime_days,
            order_frequency: total_orders, // Using total count as proxy
            avg_days_between_orders,
            total_items,
            avg_items_per_order,
            avg_review_score,
            min_review_score
        };
    }
    /**
     * Extract geographic features (27 features)
     * One-hot encoded state features
     */
    extractGeographicFeatures(user) {
        const features = {
            state_AL: 0, state_AM: 0, state_AP: 0, state_BA: 0, state_CE: 0,
            state_DF: 0, state_ES: 0, state_GO: 0, state_MA: 0, state_MG: 0,
            state_MS: 0, state_MT: 0, state_PA: 0, state_PB: 0, state_PE: 0,
            state_PI: 0, state_PR: 0, state_RJ: 0, state_RN: 0, state_RO: 0,
            state_RR: 0, state_RS: 0, state_SC: 0, state_SE: 0, state_SP: 0,
            state_TO: 0
        };
        const userState = user.customer_state ? user.customer_state.toUpperCase() : '';
        const stateKey = `state_${userState}`;
        if (stateKey in features) {
            features[stateKey] = 1;
        }
        return features;
    }
    /**
     * Extract temporal features (5 features - removed 3 leaky features)
     */
    extractTemporalFeatures(orders, user) {
        if (orders.length === 0) {
            return {
                preferred_shopping_hour: 0,
                preferred_shopping_day: 0,
                is_weekend_shopper: 0,
                order_hour_variance: 0,
                order_month_diversity: 0
            };
        }
        const now = new Date();
        // Extract hours and days
        const hours = [];
        const days = [];
        const months = new Set();
        let weekendOrders = 0;
        orders.forEach(order => {
            const date = new Date(order.order_purchase_timestamp);
            const hour = date.getHours();
            const day = date.getDay(); // 0 = Sunday, 6 = Saturday
            const month = date.getMonth();
            hours.push(hour);
            days.push(day);
            months.add(month);
            // Match Python: Friday (5) and Saturday (6) are weekend
            // JavaScript getDay(): Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
            if (day === 5 || day === 6) {
                weekendOrders++;
            }
        });
        // Preferred shopping hour (mode)
        const hourCounts = new Map();
        hours.forEach(h => hourCounts.set(h, (hourCounts.get(h) || 0) + 1));
        const preferred_shopping_hour = Array.from(hourCounts.entries())
            .reduce((a, b) => a[1] > b[1] ? a : b)[0];
        // Preferred shopping day (mode)
        const dayCounts = new Map();
        days.forEach(d => dayCounts.set(d, (dayCounts.get(d) || 0) + 1));
        const preferred_shopping_day = Array.from(dayCounts.entries())
            .reduce((a, b) => a[1] > b[1] ? a : b)[0];
        // Weekend shopper ratio
        const is_weekend_shopper = weekendOrders / orders.length;
        // Hour variance (consistency)
        const avgHour = hours.reduce((a, b) => a + b, 0) / hours.length;
        const hourVariance = hours.reduce((sum, h) => sum + Math.pow(h - avgHour, 2), 0) / hours.length;
        const order_hour_variance = Math.sqrt(hourVariance);
        // Month diversity
        const order_month_diversity = months.size;
        return {
            preferred_shopping_hour,
            preferred_shopping_day,
            is_weekend_shopper,
            order_hour_variance,
            order_month_diversity
        };
    }
    /**
     * Extract product-based features (5 features - removed avg_product_weight)
     */
    extractProductFeatures(orders, products) {
        if (orders.length === 0 || products.length === 0) {
            return {
                category_diversity: 0,
                avg_product_price: 0,
                price_range_preference: 0,
                total_product_categories: 0,
                preferred_category_count: 0
            };
        }
        // Build product map
        const productMap = new Map();
        products.forEach(p => productMap.set(p.product_id, p));
        const categories = new Set();
        const categoryCounts = new Map();
        let totalPrice = 0;
        let priceCount = 0;
        orders.forEach(order => {
            order.items?.forEach((item) => {
                const product = productMap.get(item.product_id);
                if (product) {
                    // Category
                    if (product.product_category_name) {
                        const cat = product.product_category_name;
                        categories.add(cat);
                        categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
                    }
                    // Price - Match Python: use base price, not weighted by quantity
                    if (product.price) {
                        totalPrice += product.price;
                        priceCount += 1;
                    }
                }
            });
        });
        const category_diversity = categories.size;
        const total_product_categories = categories.size;
        const avg_product_price = priceCount > 0 ? totalPrice / priceCount : 0;
        // Price range preference (0=low <50, 1=mid 50-200, 2=high >200)
        let price_range_preference = 0;
        if (avg_product_price < 50)
            price_range_preference = 0;
        else if (avg_product_price <= 200)
            price_range_preference = 1;
        else
            price_range_preference = 2;
        // Preferred category count
        const preferred_category_count = categoryCounts.size > 0
            ? Math.max(...Array.from(categoryCounts.values()))
            : 0;
        return {
            category_diversity,
            avg_product_price,
            price_range_preference,
            total_product_categories,
            preferred_category_count
        };
    }
    /**
     * Extract review engagement features (3 new features)
     */
    extractReviewEngagementFeatures(orders, reviews) {
        if (orders.length === 0) {
            return {
                review_submission_rate: 0,
                has_comment_rate: 0,
                avg_review_length: 0
            };
        }
        const review_submission_rate = reviews.length / orders.length;
        let commentsCount = 0;
        let totalLength = 0;
        reviews.forEach(r => {
            if (r.review_comment_message && r.review_comment_message.trim().length > 0) {
                commentsCount++;
                totalLength += r.review_comment_message.length;
            }
        });
        const has_comment_rate = reviews.length > 0 ? commentsCount / reviews.length : 0;
        const avg_review_length = commentsCount > 0 ? totalLength / commentsCount : 0;
        return {
            review_submission_rate,
            has_comment_rate,
            avg_review_length
        };
    }
}
exports.FeatureExtractionService = FeatureExtractionService;
