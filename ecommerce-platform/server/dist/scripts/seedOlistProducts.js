"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const Product_1 = __importDefault(require("../models/Product"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// @ts-ignore
const csv_parser_1 = __importDefault(require("csv-parser"));
dotenv_1.default.config({ path: path_1.default.join(__dirname, '../../.env') });
const DATASET_DIR = path_1.default.join(__dirname, '../../../../Dataset');
async function getCategoryTranslations() {
    const translations = new Map();
    return new Promise((resolve, reject) => {
        const transPath = path_1.default.join(DATASET_DIR, 'product_category_name_translation.csv');
        if (!fs_1.default.existsSync(transPath)) {
            console.warn(`Translation File Not Found: ${transPath}. Will use portuguese names.`);
            resolve(translations);
            return;
        }
        fs_1.default.createReadStream(transPath)
            .pipe((0, csv_parser_1.default)())
            .on('data', (data) => {
            translations.set(data.product_category_name, data.product_category_name_english);
        })
            .on('end', () => resolve(translations))
            .on('error', reject);
    });
}
function generateDynamicImageUrl(categoryEnglish) {
    const customImages = [
        '/images/asics.jpg',
        '/images/basketball.jpg',
        '/images/cricket.jpg',
        '/images/football.jpg',
        '/images/hoodie.jpg',
        '/images/nike.jpg',
        '/images/shirt.jpg',
        '/images/sketchers.jpg',
        '/images/tshirt.jpg'
    ];
    // Pick a random image from the custom collection for everything
    const randomIndex = Math.floor(Math.random() * customImages.length);
    return customImages[randomIndex];
}
async function seedOlistProducts() {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';
        await mongoose_1.default.connect(mongoUri);
        console.log('Connected to MongoDB');
        // 1. Load Translations
        const translations = await getCategoryTranslations();
        console.log(`Loaded ${translations.size} category translations.`);
        // 2. Read Products CSV
        const productsPath = path_1.default.join(DATASET_DIR, 'olist_products_dataset.csv');
        if (!fs_1.default.existsSync(productsPath)) {
            throw new Error(`Products CSV not found at ${productsPath}`);
        }
        console.log('Clearing existing products...');
        await Product_1.default.deleteMany({});
        console.log('Cleared existing products.');
        const batchSize = 1000;
        let batch = [];
        let count = 0;
        console.log('Reading and inserting products...');
        const readStream = fs_1.default.createReadStream(productsPath).pipe((0, csv_parser_1.default)());
        for await (const row of readStream) {
            const ptCategory = row.product_category_name;
            const enCategory = translations.get(ptCategory) || ptCategory || 'other';
            // Assign dynamic image based on translated category
            const imageUrl = generateDynamicImageUrl(enCategory);
            // Generate realistic random price and stock since Olist products table lacks pricing
            // (Pricing is usually in order_items in Olist)
            const price = parseFloat((Math.random() * 200 + 10).toFixed(2));
            const stock = Math.floor(Math.random() * 100) + 1;
            const product = {
                product_id: row.product_id,
                product_category_name: enCategory,
                product_name_lenght: row.product_name_lenght ? parseInt(row.product_name_lenght) : 0,
                product_description_lenght: row.product_description_lenght ? parseInt(row.product_description_lenght) : 0,
                product_photos_qty: row.product_photos_qty ? parseInt(row.product_photos_qty) : 0,
                product_weight_g: row.product_weight_g ? parseInt(row.product_weight_g) : 0,
                product_length_cm: row.product_length_cm ? parseInt(row.product_length_cm) : 0,
                product_height_cm: row.product_height_cm ? parseInt(row.product_height_cm) : 0,
                product_width_cm: row.product_width_cm ? parseInt(row.product_width_cm) : 0,
                price: price,
                description: `A high quality product from the ${enCategory.replace(/_/g, ' ')} category.`,
                imageUrl: imageUrl,
                stock: stock
            };
            batch.push(product);
            count++;
            if (batch.length >= batchSize) {
                await Product_1.default.insertMany(batch);
                process.stdout.write(`\rInserted ${count} products...`);
                batch = [];
            }
        }
        if (batch.length > 0) {
            await Product_1.default.insertMany(batch);
        }
        console.log(`\nSuccessfully seeded a total of ${count} Olist products with dynamic images!`);
        process.exit(0);
    }
    catch (error) {
        console.error('Error seeding products:', error);
        process.exit(1);
    }
}
seedOlistProducts();
