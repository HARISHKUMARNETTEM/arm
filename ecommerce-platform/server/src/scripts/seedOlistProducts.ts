import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/Product';
import path from 'path';
import fs from 'fs';
// @ts-ignore
import csvParser from 'csv-parser';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const DATASET_DIR = path.join(__dirname, '../../../../Dataset');

async function getCategoryTranslations(): Promise<Map<string, string>> {
    const translations = new Map<string, string>();
    return new Promise((resolve, reject) => {
        const transPath = path.join(DATASET_DIR, 'product_category_name_translation.csv');
        if (!fs.existsSync(transPath)) {
            console.warn(`Translation File Not Found: ${transPath}. Will use portuguese names.`);
            resolve(translations);
            return;
        }

        fs.createReadStream(transPath)
            .pipe(csvParser())
            .on('data', (data) => {
                translations.set(data.product_category_name, data.product_category_name_english);
            })
            .on('end', () => resolve(translations))
            .on('error', reject);
    });
}

// ─── Theme-wise image mapping ────────────────────────────────────────────────
const categoryImageMap: Record<string, string[]> = {
    'auto': ['/images/images/automotive/a1.jpg', '/images/images/automotive/a2.jpg', '/images/images/automotive/a3.jpg', '/images/images/automotive/a4.jpg', '/images/images/automotive/a5.jpg'],
    'bed_bath_table': ['/images/images/bed/bed1.jpg', '/images/images/bed/bed2.jpg', '/images/images/bed/bed3.jpg', '/images/images/bed/table1.avif', '/images/images/bed/table2.avif', '/images/images/bed/table3.avif', '/images/images/bed/table4.jpg'],
    'computers_accessories': ['/images/images/computers/c1.jpg', '/images/images/computers/c2.jpg', '/images/images/computers/c3.jpg', '/images/images/computers/c4.jpg', '/images/images/computers/c5.jpg'],
    'computers': ['/images/images/computers/c1.jpg', '/images/images/computers/c2.jpg', '/images/images/computers/c3.jpg', '/images/images/computers/c4.jpg', '/images/images/computers/c5.jpg'],
    'furniture_decor': ['/images/images/furniture/f1.jpg', '/images/images/furniture/f2.jpg', '/images/images/furniture/f3.jpg', '/images/images/furniture/f4.jpg', '/images/images/furniture/f5.jpg'],
    'furniture_living_room': ['/images/images/furniture/f1.jpg', '/images/images/furniture/f2.jpg', '/images/images/furniture/f3.jpg', '/images/images/furniture/f4.jpg', '/images/images/furniture/f5.jpg'],
    'furniture_bedroom': ['/images/images/furniture/f1.jpg', '/images/images/furniture/f2.jpg', '/images/images/furniture/f3.jpg', '/images/images/furniture/f4.jpg', '/images/images/furniture/f5.jpg'],
    'furniture_mattress_and_upholstery': ['/images/images/furniture/f1.jpg', '/images/images/furniture/f2.jpg', '/images/images/furniture/f3.jpg', '/images/images/furniture/f4.jpg', '/images/images/furniture/f5.jpg'],
    'office_furniture': ['/images/images/furniture/f1.jpg', '/images/images/furniture/f2.jpg', '/images/images/furniture/f3.jpg', '/images/images/furniture/f4.jpg', '/images/images/furniture/f5.jpg'],
    'health_beauty': ['/images/images/health/h1.jpg', '/images/images/health/h2.jpg', '/images/images/health/h3.jpg', '/images/images/health/h4.jpg', '/images/images/health/h5.jpg'],
    'perfumery': ['/images/images/health/h1.jpg', '/images/images/health/h2.jpg', '/images/images/health/h3.jpg', '/images/images/health/h4.jpg', '/images/images/health/h5.jpg'],
    'housewares': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'kitchen_dining_laundry_garden_furniture': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'home_appliances': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'home_appliances_2': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'small_appliances': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'telephony': ['/images/images/mobiles/m1.jpg', '/images/images/mobiles/m2.jpg', '/images/images/mobiles/m3.jpg', '/images/images/mobiles/m4.jpg', '/images/images/mobiles/m5.jpg'],
    'electronics': ['/images/images/mobiles/m1.jpg', '/images/images/mobiles/m2.jpg', '/images/images/mobiles/m3.jpg', '/images/images/mobiles/m4.jpg', '/images/images/mobiles/m5.jpg'],
    'fixed_telephony': ['/images/images/mobiles/m1.jpg', '/images/images/mobiles/m2.jpg', '/images/images/mobiles/m3.jpg', '/images/images/mobiles/m4.jpg', '/images/images/mobiles/m5.jpg'],
    'tablets_printing_image': ['/images/images/mobiles/m1.jpg', '/images/images/mobiles/m2.jpg', '/images/images/mobiles/m3.jpg', '/images/images/mobiles/m4.jpg', '/images/images/mobiles/m5.jpg'],
    'sports_leisure': ['/images/images/sports/sports1.jpg', '/images/images/sports/sports2.jpg', '/images/images/sports/sports3.jpg', '/images/images/sports/sports4.jpg', '/images/images/sports/sports5.jpg'],
    'toys': ['/images/images/toys/t1.jpg', '/images/images/toys/t2.jpg', '/images/images/toys/t3.jpg', '/images/images/toys/t4.jpg', '/images/images/toys/t5.jpg'],
    'baby': ['/images/images/toys/t1.jpg', '/images/images/toys/t2.jpg', '/images/images/toys/t3.jpg', '/images/images/toys/t4.jpg', '/images/images/toys/t5.jpg'],
    'diapers_and_hygiene': ['/images/images/toys/t1.jpg', '/images/images/toys/t2.jpg', '/images/images/toys/t3.jpg', '/images/images/toys/t4.jpg', '/images/images/toys/t5.jpg'],
    'watches_gifts': ['/images/images/watchs/w1.jpg', '/images/images/watchs/w2.jpg', '/images/images/watchs/w3.jpg', '/images/images/watchs/w4.jpg', '/images/images/watchs/w5.jpg'],
    'fashion_bags_accessories': ['/images/images/watchs/w1.jpg', '/images/images/watchs/w2.jpg', '/images/images/watchs/w3.jpg', '/images/images/watchs/w4.jpg', '/images/images/watchs/w5.jpg'],
    'fashion_shoes': ['/images/images/sports/sports1.jpg', '/images/images/sports/sports2.jpg', '/images/images/sports/sports3.jpg', '/images/images/sports/sports4.jpg', '/images/images/sports/sports5.jpg'],
    'fashion_male_clothing': ['/images/images/sports/sports1.jpg', '/images/images/sports/sports2.jpg', '/images/images/sports/sports3.jpg', '/images/images/sports/sports4.jpg', '/images/images/sports/sports5.jpg'],
    'fashion_underwear_beach': ['/images/images/sports/sports1.jpg', '/images/images/sports/sports2.jpg', '/images/images/sports/sports3.jpg', '/images/images/sports/sports4.jpg', '/images/images/sports/sports5.jpg'],
    'garden_tools': ['/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg', '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg', '/images/images/houseware/h5.jpg'],
    'construction_tools_safety': ['/images/images/automotive/a1.jpg', '/images/images/automotive/a2.jpg', '/images/images/automotive/a3.jpg', '/images/images/automotive/a4.jpg', '/images/images/automotive/a5.jpg'],
    'construction_tools_lights': ['/images/images/automotive/a1.jpg', '/images/images/automotive/a2.jpg', '/images/images/automotive/a3.jpg', '/images/images/automotive/a4.jpg', '/images/images/automotive/a5.jpg'],
    'cool_stuff': ['/images/images/toys/t1.jpg', '/images/images/toys/t2.jpg', '/images/images/toys/t3.jpg', '/images/images/toys/t4.jpg', '/images/images/toys/t5.jpg'],
    'stationery': ['/images/images/computers/c1.jpg', '/images/images/computers/c2.jpg', '/images/images/computers/c3.jpg', '/images/images/computers/c4.jpg', '/images/images/computers/c5.jpg'],
};

// Fallback Portuguese-to-English translations for categories missing from the CSV
const fallbackTranslations: Record<string, string> = {
    'informatica_acessorios': 'computers_accessories',
    'automotivo': 'auto',
    'moveis_decoracao': 'furniture_decor',
    'cama_mesa_banho': 'bed_bath_table',
    'beleza_saude': 'health_beauty',
    'esporte_lazer': 'sports_leisure',
    'relogios_presentes': 'watches_gifts',
    'utilidades_domesticas': 'housewares',
    'telefonia': 'telephony',
    'eletronicos': 'electronics',
    'brinquedos': 'toys',
    'bebes': 'baby',
    'perfumaria': 'perfumery',
    'ferramentas_jardim': 'garden_tools',
    'papelaria': 'stationery',
    'moveis_escritorio': 'office_furniture',
    'moveis_sala': 'furniture_living_room',
    'moveis_quarto': 'furniture_bedroom',
    'moveis_colchao_e_estofado': 'furniture_mattress_and_upholstery',
    'telefonia_fixa': 'fixed_telephony',
    'tablets_impressao_imagem': 'tablets_printing_image',
    'eletrodomesticos': 'home_appliances',
    'eletrodomesticos_2': 'home_appliances_2',
    'eletroportateis': 'small_appliances',
    'cozinha_sala_copa_eletrodomesticos': 'kitchen_dining_laundry_garden_furniture',
    'fashion_bolsas_e_acessorios': 'fashion_bags_accessories',
    'fashion_calcados': 'fashion_shoes',
    'fashion_roupa_masculina': 'fashion_male_clothing',
    'fashion_underwear_e_moda_praia': 'fashion_underwear_beach',
    'fraldas_higiene': 'diapers_and_hygiene',
    'ferramentas_construcao_seguranca': 'construction_tools_safety',
    'ferramentas_construcao_iluminacao': 'construction_tools_lights',
    'legal': 'cool_stuff',
    'pcs': 'computers',
    'artigos_de_festas': 'party_supplies',
    'artigos_de_natal': 'christmas_supplies',
    'agro_industria_e_comercio': 'agro_industry_and_commerce',
    'livros_interesse_geral': 'books_general_interest',
    'livros_tecnicos': 'books_technical',
    'livros_importados': 'books_imported',
    'alimentos': 'food',
    'alimentos_bebidas': 'food_drink',
    'bebidas': 'drinks',
    'consoles_games': 'consoles_games',
    'construcao_ferramentas_construcao': 'construction_tools_construction',
    'construcao_ferramentas_ferramentas': 'construction_tools_tools',
    'flores': 'flowers',
    'instrumentos_musicais': 'musical_instruments',
    'malas_acessorios': 'luggage_accessories',
    'pet_shop': 'pet_shop',
    'sinalizacao_e_seguranca': 'signaling_and_security',
    'industria_comercio_e_negocios': 'industry_commerce_and_business',
    'climatizacao': 'air_conditioning',
    'seguros_e_servicos': 'insurance_and_services',
    'portateis_casa_forno_e_cafe': 'small_appliances_home_oven_and_coffee',
};

// Fallback images for categories not in the map
const fallbackImages = [
    '/images/images/houseware/h1.jpg', '/images/images/houseware/h2.jpg',
    '/images/images/houseware/h3.jpg', '/images/images/houseware/h4.jpg',
    '/images/images/houseware/h5.jpg'
];

function generateDynamicImageUrl(categoryEnglish: string): string {
    const cat = categoryEnglish.toLowerCase().replace(/\s+/g, '_');
    const images = categoryImageMap[cat] || fallbackImages;
    const randomIndex = Math.floor(Math.random() * images.length);
    return images[randomIndex];
}

// ─── Dynamic descriptions per theme ────────────────────────────────────────
const categoryDescriptions: Record<string, string[]> = {
    'auto': [
        'Premium automotive accessory for your vehicle.',
        'Durable car essential built for everyday use.',
        'High-performance auto part with sleek design.',
        'Must-have accessory for road enthusiasts.',
        'Reliable automotive gear for long drives.',
    ],
    'bed_bath_table': [
        'Soft, luxurious bedding for a restful night.',
        'Elegant bath essentials for your daily routine.',
        'Cozy bed linens crafted from premium fabric.',
        'Stylish table setting to elevate your dining.',
        'Plush bath towel set with a spa-like feel.',
    ],
    'computers_accessories': [
        'High-speed accessory for your workstation setup.',
        'Ergonomic computer peripheral for productivity.',
        'Sleek tech accessory with modern connectivity.',
        'Reliable gadget to upgrade your desk setup.',
        'Precision-built computing tool for professionals.',
    ],
    'computers': [
        'High-speed accessory for your workstation setup.',
        'Ergonomic computer peripheral for productivity.',
        'Sleek tech accessory with modern connectivity.',
        'Reliable gadget to upgrade your desk setup.',
        'Precision-built computing tool for professionals.',
    ],
    'furniture_decor': [
        'Modern furniture piece with minimalist design.',
        'Handcrafted décor accent for your living space.',
        'Versatile furniture that blends style and comfort.',
        'Statement piece to transform any room.',
        'Contemporary home furnishing with clean lines.',
    ],
    'furniture_living_room': [
        'Comfortable living room furniture with clean lines.',
        'Stylish sofa designed for modern interiors.',
        'Cozy living room accent for everyday comfort.',
        'Premium upholstered piece for relaxation.',
        'Elegant seating solution for your home.',
    ],
    'furniture_bedroom': [
        'Elegant bedroom furniture for a peaceful retreat.',
        'Sturdy wardrobe with a sleek modern finish.',
        'Space-saving bedroom essential with smart storage.',
        'Premium nightstand crafted from solid wood.',
        'Cozy bedroom set designed for restful nights.',
    ],
    'health_beauty': [
        'Revitalizing skincare with natural ingredients.',
        'Gentle beauty essential for your daily routine.',
        'Nourishing health product for radiant results.',
        'Premium wellness item for self-care lovers.',
        'Refreshing beauty formula for a healthy glow.',
    ],
    'perfumery': [
        'Captivating fragrance with long-lasting allure.',
        'Elegant perfume crafted from floral notes.',
        'Fresh scent perfect for everyday wear.',
        'Luxury fragrance that makes a statement.',
        'Subtle aroma blending warmth and sophistication.',
    ],
    'housewares': [
        'Practical kitchen tool for effortless cooking.',
        'Durable houseware built for daily use.',
        'Clever home gadget to simplify your routine.',
        'Quality kitchen essential with ergonomic grip.',
        'Versatile houseware item for modern homes.',
    ],
    'home_appliances': [
        'Energy-efficient appliance for smart living.',
        'Compact home device with intuitive controls.',
        'Reliable household appliance for daily tasks.',
        'Modern kitchen appliance with sleek design.',
        'High-performance home gadget built to last.',
    ],
    'telephony': [
        'Sleek mobile accessory for your smartphone.',
        'Fast-charging phone gadget with smart features.',
        'Premium mobile gear for seamless connectivity.',
        'Stylish phone case with shockproof protection.',
        'Wireless mobile device for on-the-go use.',
    ],
    'electronics': [
        'Cutting-edge electronic gadget with modern tech.',
        'Compact device packed with smart features.',
        'High-performance electronic for tech enthusiasts.',
        'Innovative gadget designed for everyday use.',
        'Premium electronic built for reliability.',
    ],
    'sports_leisure': [
        'Lightweight sports gear for peak performance.',
        'Durable fitness equipment for active lifestyles.',
        'Athletic essential for outdoor adventures.',
        'Comfortable activewear for training sessions.',
        'High-quality sports accessory for athletes.',
    ],
    'toys': [
        'Fun and colorful toy for creative play.',
        'Educational plaything that sparks imagination.',
        'Safe and engaging toy for all ages.',
        'Interactive game set for family fun.',
        'Adorable toy crafted with child-safe materials.',
    ],
    'baby': [
        'Gentle baby essential for your little one.',
        'Soft and safe product for infant care.',
        'Adorable baby item made from organic materials.',
        'Must-have nursery accessory for new parents.',
        'Cozy baby gear designed for everyday comfort.',
    ],
    'watches_gifts': [
        'Elegant timepiece with a classic design.',
        'Stylish watch perfect for any occasion.',
        'Premium gift set curated for special moments.',
        'Sophisticated wristwatch with precision movement.',
        'Beautiful gift box for someone special.',
    ],
    'fashion_bags_accessories': [
        'Chic handbag with a modern silhouette.',
        'Trendy fashion accessory for everyday style.',
        'Premium leather bag with elegant stitching.',
        'Versatile tote designed for work and play.',
        'Statement accessory to complete your look.',
    ],
    'fashion_shoes': [
        'Comfortable sneakers with a modern design.',
        'Stylish footwear for everyday confidence.',
        'Lightweight shoes built for all-day wear.',
        'Trendy kicks with cushioned support.',
        'Premium walking shoes with breathable fabric.',
    ],
    'fashion_male_clothing': [
        'Sharp menswear crafted for modern style.',
        'Comfortable casual wear with a tailored fit.',
        'Premium cotton shirt for a polished look.',
        'Versatile outerwear for any season.',
        'Classic wardrobe essential built to last.',
    ],
    'garden_tools': [
        'Durable garden tool for effortless landscaping.',
        'Ergonomic gardening accessory for green thumbs.',
        'Premium outdoor tool built for tough jobs.',
        'Compact garden gadget for small spaces.',
        'Weather-resistant equipment for your garden.',
    ],
    'cool_stuff': [
        'Trendy gadget with a unique twist.',
        'Fun novelty item that turns heads.',
        'Clever lifestyle product for curious minds.',
        'Quirky accessory that adds personality.',
        'Innovative item perfect for gifting.',
    ],
    'stationery': [
        'Premium notebook with smooth writing paper.',
        'Elegant pen set for daily journaling.',
        'Creative stationery for students and artists.',
        'Sleek desk accessory for an organized space.',
        'High-quality writing tool for professionals.',
    ],
    'construction_tools_safety': [
        'Heavy-duty construction tool for tough projects.',
        'Reliable safety gear for building sites.',
        'Professional-grade tool with ergonomic design.',
        'Durable power tool for precision work.',
        'Essential safety equipment for professionals.',
    ],
};

function generateDynamicDescription(categoryEnglish: string): string {
    const cat = categoryEnglish.toLowerCase().replace(/\s+/g, '_');
    const descriptions = categoryDescriptions[cat];
    if (descriptions && descriptions.length > 0) {
        const randomIndex = Math.floor(Math.random() * descriptions.length);
        return descriptions[randomIndex];
    }
    // Fallback: a natural description using the category name
    const readableName = categoryEnglish.replace(/_/g, ' ');
    const fallbackPool = [
        `Premium ${readableName} product crafted with quality materials.`,
        `Top-rated ${readableName} item for everyday use.`,
        `Stylish ${readableName} pick curated by our team.`,
        `Reliable and well-reviewed ${readableName} essential.`,
        `A must-have from our ${readableName} collection.`,
    ];
    return fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
}

async function seedOlistProducts() {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce_churn_db';
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        // 1. Load Translations
        const translations = await getCategoryTranslations();
        console.log(`Loaded ${translations.size} category translations.`);

        // 2. Read Products CSV
        const productsPath = path.join(DATASET_DIR, 'olist_products_dataset.csv');
        if (!fs.existsSync(productsPath)) {
            throw new Error(`Products CSV not found at ${productsPath}`);
        }

        console.log('Clearing existing products...');
        await Product.deleteMany({});
        console.log('Cleared existing products.');

        const batchSize = 1000;
        let batch: any[] = [];
        let count = 0;

        console.log('Reading and inserting products with theme-wise images...');
        
        const readStream = fs.createReadStream(productsPath).pipe(csvParser());

        for await (const row of readStream) {
            const ptCategory = row.product_category_name;
            // Try CSV translation first, then fallback map, then original
            const csvTranslation = translations.get(ptCategory);
            let enCategory: string;
            if (csvTranslation) {
                enCategory = csvTranslation;
            } else {
                const ptNormalized = (ptCategory || '').toLowerCase().replace(/\s+/g, '_');
                enCategory = fallbackTranslations[ptNormalized] || ptCategory || 'other';
            }
            
            // Assign theme-wise image based on translated category
            const imageUrl = generateDynamicImageUrl(enCategory);
            
            // Generate theme-relevant description
            const description = generateDynamicDescription(enCategory);
            
            // Generate realistic random price and stock since Olist products table lacks pricing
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
                description: description,
                imageUrl: imageUrl,
                stock: stock
            };

            batch.push(product);
            count++;

            if (batch.length >= batchSize) {
                await Product.insertMany(batch);
                process.stdout.write(`\rInserted ${count} products...`);
                batch = [];
            }
        }

        if (batch.length > 0) {
            await Product.insertMany(batch);
        }

        console.log(`\nSuccessfully seeded a total of ${count} Olist products with theme-wise images!`);
        process.exit(0);

    } catch (error) {
        console.error('Error seeding products:', error);
        process.exit(1);
    }
}

seedOlistProducts();
