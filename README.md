# Arc — AI-Powered E-Commerce Platform

An intelligent e-commerce platform with integrated Machine Learning capabilities for **churn prediction**, **NLP-based auto-replies**, and **personalized product recommendations**. Built as a capstone project demonstrating full-stack development combined with applied ML/NLP.

---

## 🏗️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18 + TypeScript | SPA with component-based architecture |
| **Styling** | Vanilla CSS + CSS Variables | Design system with tokens |
| **Build Tool** | Vite | Fast HMR dev server & optimized builds |
| **Backend API** | Express.js + TypeScript | RESTful API server |
| **Database** | MongoDB + Mongoose | NoSQL document store |
| **ML Service** | Flask + FastAPI (Python) | ML model serving, auto-reply endpoints |
| **Churn Model** | scikit-learn (Random Forest) | Customer churn prediction |
| **NLP Engine** | PyTorch + Transformers (Flan-T5) | Dynamic review auto-reply (Fine-tuned generative AI) |
| **Recommendations** | pandas + Content-Based Filtering | Personalized product recommendations |
| **Dataset** | Olist (Brazilian E-commerce) | ~30K products, 100K orders |

---

## 📐 High-Level Design (HLD)

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (React)                           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │   Home   │ │   Shop   │ │ Product  │ │  Admin   │          │
│  │  (Feed)  │ │ (Browse) │ │ Details  │ │Dashboard │          │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘          │
│       │             │            │             │                │
│       └─────────────┴────────────┴─────────────┘                │
│                          │                                      │
│                     HTTP Requests                               │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    SERVER (Express.js)                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │  Auth    │ │ Products │ │  Orders  │ │ Reviews  │           │
│  │ Routes  │ │  Routes  │ │  Routes  │ │  Routes  │           │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘           │
│       └─────────────┴────────────┴─────────────┘                 │
│                          │              │                         │
│                     MongoDB        HTTP to ML                    │
└──────────────────────┬──────────────────┬────────────────────────┘
                       │                  │
                       ▼                  ▼
┌──────────────────────────┐  ┌────────────────────────────────────┐
│      MongoDB             │  │       ML SERVICE (Flask)            │
│  ┌────────────────┐      │  │  ┌──────────┐ ┌──────────────────┐ │
│  │ Users          │      │  │  │  Churn   │ │ NLP Auto-Reply   │ │
│  │ Products       │      │  │  │ Predictor│ │ (TextBlob)       │ │
│  │ Orders         │      │  │  └──────────┘ └──────────────────┘ │
│  │ Reviews        │      │  │  ┌──────────────────────────────┐  │
│  │ Carts          │      │  │  │ Recommendation Engine        │  │
│  └────────────────┘      │  │  │ (Content-Based Filtering)    │  │
└──────────────────────────┘  │  └──────────────────────────────┘  │
                              └────────────────────────────────────┘
```

### Request Flow
1. **Client** sends HTTP request to Express server (port 5000)
2. **Server** queries MongoDB for data, optionally forwards to ML service (port 5001)
3. **ML Service** runs predictions/NLP/recommendations and returns results
4. **Server** assembles response and returns to client

---

## 🔬 Low-Level Design (LLD)

### Database Schema

```
Users
├── customer_id (string, unique)
├── email (string, unique)
├── password (string, hashed)
├── role (enum: user | admin)
└── customer_unique_id (string)

Products
├── product_id (string, unique)
├── product_category_name (string)
├── price (number)
├── description (string)
├── imageUrl (string)
├── stock (number)
└── [Olist dimensions: weight, height, width, length]

Orders
├── order_id (string, unique)
├── customer_id → Users.customer_id
├── order_status (enum: created → paid → shipped → delivered)
├── items[] → { product_id, quantity, price }
├── order_purchase_timestamp (Date)
└── order_delivered_customer_date (Date)

Reviews
├── review_id (string, unique)
├── order_id → Orders.order_id
├── review_score (1-5)
├── review_comment_message (string)
├── automated_response (string)     ← NLP-generated
├── response_sentiment (string)     ← NLP sentiment label
├── response_confidence (number)    ← NLP confidence score
└── review_answer_timestamp (Date)

Carts
├── customer_id → Users.customer_id
└── items[] → { product_id, quantity }
```

### ML Pipeline Architecture

#### 1. Churn Prediction Pipeline
```
Raw Olist Data → Feature Engineering (49 features) → Random Forest Model → Risk Score
                      │
                      ├── RFM Features (Recency, Frequency, Monetary)
                      ├── Delivery Performance (delay days, on-time %)
                      ├── Review Scores (avg, count)
                      └── Order Patterns (intervals, categories)
```

#### 2. NLP Auto-Reply Pipeline
```
Customer Review → Preprocessing → Flan-T5 Inference → Dynamic Reply
                       │                    │
                ┌──────┴──────┐    ┌────────┴────────┐
                │ Lowercase   │    │ Beam Search     │
                │ Emoji→Text  │    │ (num_beams=5)   │
                │ SpellCheck  │    │ + Temperature   │
                │ Clean chars │    │ + Top-k/Top-p   │
                └─────────────┘    └─────────────────┘
```

#### 3. Recommendation Engine
```
User Login → Fetch Order History → Extract Categories → Content-Based Filtering
                                                               │
                                              ┌────────────────┼────────────────┐
                                              ▼                ▼                ▼
                                         Has Orders?     No Orders?      No Products?
                                              │                │                │
                                     Filter by past    Cold-Start:       Empty response
                                      categories       Random sample
```

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | User registration |
| `POST` | `/api/auth/login` | User login (JWT) |
| `GET` | `/api/products` | All products |
| `GET` | `/api/products/trending` | Trending products (by order volume) |
| `GET` | `/api/products/random` | Random product discovery |
| `GET` | `/api/products/recommend/:userId` | ML-powered recommendations |
| `GET` | `/api/products/:id` | Single product |
| `POST` | `/api/orders` | Create order |
| `GET` | `/api/orders/user/:userId` | User's orders |
| `POST` | `/api/reviews` | Submit review (triggers NLP auto-reply) |
| `GET` | `/api/reviews/product/:id` | Product reviews |
| `POST` | `/predict` | Churn prediction (ML Service) |
| `POST` | `/recommend` | Recommendation engine (ML Service) |
| `POST` | `/generate-review-response` | NLP auto-reply (ML Service) |
| `GET` | `/health` | ML service health check |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB (local or Atlas)

### Installation

```bash
# 1. Clone the repo
git clone <repo-url> && cd arm2

# 2. Install server dependencies
cd ecommerce-platform/server
npm install

# 3. Install client dependencies
cd ../client
npm install

# 4. Install ML dependencies
cd ../../ml-service
pip install -r requirements.txt

# 5. Set up environment variables
# Server: ecommerce-platform/server/.env
MONGODB_URI=mongodb://localhost:27017/ecommerce_churn_db
PORT=5000
JWT_SECRET=your_jwt_secret
```

### Running the Application

```bash
# Terminal 1: Start MongoDB (if local)
mongod

# Terminal 2: Start backend server
cd ecommerce-platform/server
npm run dev

# Terminal 3: Start frontend
cd ecommerce-platform/client
npm run dev

# Terminal 4: Start ML service
cd ml-service
python app.py
```

### Seeding Data

```bash
cd ecommerce-platform/server
npx ts-node src/scripts/seedProducts.ts       # Small demo dataset (9 products)
# OR
npx ts-node src/scripts/seedOlistProducts.ts   # Full Olist dataset (~30K products)
```

---

## 🔮 Next Features & Updates

### Short-Term (Next Sprint)
| Feature | Description | Complexity |
|---|---|---|
| **Wishlist** | Save-for-later functionality with localStorage/DB persistence | Low |
| **Product Search** | Full-text search with MongoDB Atlas Search or regex | Medium |
| **Email Notifications** | Order confirmation, shipping updates (Nodemailer/SendGrid) | Medium |
| **Image Upload** | Admin panel product image upload with Multer + cloud storage | Medium |
| **Review Moderation** | Admin approval queue for reviews before publishing | Low |

### Medium-Term (Future Sprints)
| Feature | Description | Complexity |
|---|---|---|
| **Collaborative Filtering** | User-user similarity matrix for "Users who bought X also bought Y" | High |
| **Real-time Notifications** | WebSocket-based (Socket.io) order status updates | Medium |
| **Payment Integration** | Stripe/Razorpay checkout with webhook handling | High |
| **Product Ratings Aggregation** | Average star display on cards, sort by rating | Low |
| **Category Pages** | Dedicated browsing pages per category with filters | Medium |
| **Order Analytics** | Revenue charts, top categories, monthly growth (Chart.js) | Medium |

### Long-Term (Scaling)
| Feature | Description | Complexity |
|---|---|---|
| **Microservices Architecture** | Split into auth, product, order, ML services | High |
| **Redis Caching** | Cache trending products, user sessions, recommendation results | Medium |
| **CDN for Images** | CloudFront/Cloudflare for image delivery | Medium |
| **Kubernetes Deployment** | Container orchestration for ML service auto-scaling | High |
| **A/B Testing Framework** | Compare recommendation algorithms with user engagement metrics | High |
| **Fine-Tuned Transformer NLP** | Train custom RoBERTa on Olist Portuguese reviews with translation | High |

---

## 📈 Scaling Architecture

```
                    ┌─────────────┐
                    │   CDN       │
                    │ (Images)    │
                    └──────┬──────┘
                           │
┌──────────┐      ┌────────▼───────┐      ┌──────────────┐
│  Client  │─────►│  Load Balancer │─────►│ API Servers  │
│  (React) │      │  (Nginx/ALB)   │      │ (Express x3) │
└──────────┘      └────────────────┘      └──────┬───────┘
                                                  │
                           ┌──────────────────────┼────────────────┐
                           │                      │                │
                    ┌──────▼──────┐      ┌────────▼──────┐  ┌─────▼─────┐
                    │   MongoDB    │      │  Redis Cache  │  │  ML Svc   │
                    │  (Replica)   │      │  (Sessions +  │  │ (Flask x2)│
                    └─────────────┘      │  Trending)    │  └───────────┘
                                         └───────────────┘
```

### Scaling Strategies
1. **Horizontal**: Add Express instances behind load balancer
2. **Database**: MongoDB replica set + read replicas for analytics
3. **Caching**: Redis for frequently accessed data (trending, sessions)
4. **ML Service**: Separate deployment with GPU support for transformer models
5. **CDN**: Serve static assets and product images from edge locations

---

## 📁 Project Structure

```
arm2/
├── Dataset/                          # Olist CSV datasets
├── models/                           # Trained ML models
│   └── churn_prediction_pipeline.py  # Random Forest churn predictor
├── ml-service/                       # Python ML API
│   ├── app.py                        # Flask server (port 5001)
│   ├── nlp_api.py                    # FastAPI server for NLP reply (port 5002)
│   ├── nlp_service.py                # Flan-T5 inference and preprocessing
│   ├── preprocessing.py              # NLP input cleaning pipline
│   ├── train_flan_t5.py              # PyTorch script for Flan-T5 Fine-tuning
│   ├── generate_training_data.py     # Synthetic data generator
│   ├── flan_t5_review_model/         # Output directory for fine-tuned NLP model
│   ├── recommendation_service.py     # Content-based recommender 
│   └── requirements.txt
├── ecommerce-platform/
│   ├── client/                       # React frontend
│   │   ├── src/
│   │   │   ├── components/           # Navbar, ProductCard
│   │   │   ├── pages/                # Home, Shop, ProductDetails, etc.
│   │   │   ├── context/              # Auth, Cart providers
│   │   │   └── types/                # TypeScript interfaces
│   │   └── index.html
│   └── server/                       # Express backend
│       ├── src/
│       │   ├── controllers/          # Business logic
│       │   ├── models/               # Mongoose schemas
│       │   ├── routes/               # API routes
│       │   ├── services/             # Feature extraction
│       │   └── scripts/              # DB seed scripts
│       └── .env
└── README.md
```

---

## 👥 Author

Built as a capstone project demonstrating full-stack web development + applied Machine Learning.

## 📄 License

This project is for educational purposes.
