# Arc Platform — ML Architecture & Models Explained

> A comprehensive guide to every ML module, the models used, the mathematics behind them, and the end-to-end flow. Use this to explain each system to your faculty during review.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Module 1 — Customer Churn Prediction](#module-1--customer-churn-prediction)
3. [Module 2 — Product Recommendation System](#module-2--product-recommendation-system)
4. [Module 3 — NLP Auto-Reply (Review Response Generator)](#module-3--nlp-auto-reply-review-response-generator)
5. [Faculty Q&A Cheat Sheet](#faculty-qa-cheat-sheet)

---

## System Overview

```mermaid
graph TB
    subgraph Client["🌐 React Frontend (Vite + TypeScript)"]
        Home["Home Page"]
        PD["Product Details"]
        Admin["Admin Dashboard"]
    end

    subgraph Server["⚙️ Node.js / Express Backend"]
        API["REST API"]
        MongoDB[(MongoDB)]
    end

    subgraph ML["🧠 ML Service (Flask + Python)"]
        Churn["Churn Prediction<br/>Random Forest / XGBoost / LightGBM"]
        Recommend["Recommendation<br/>Content-Based Filtering"]
        NLP["NLP Auto-Reply<br/>Flan-T5 Fine-Tuned"]
    end

    Home --> API
    PD --> API
    Admin --> API
    API --> MongoDB
    API --> Churn
    API --> Recommend
    API --> NLP
```

| Service | Port | Technology |
|---------|------|------------|
| React Client | 5173 | Vite + TypeScript |
| Express Server | 5000 | Node.js + MongoDB |
| ML Service | 5001 | Flask + PyTorch |

---

## Module 1 — Customer Churn Prediction

### What It Does

Predicts whether a customer will **stop purchasing** (churn) based on their historical behavior. This allows the business to proactively retain high-risk customers.

### Architecture Flow

```mermaid
graph LR
    A["📊 Olist Dataset<br/>(6 CSV files)"] --> B["Data Preparation<br/>(data_preparation.py)"]
    B --> C["49 Engineered<br/>Features"]
    C --> D["SMOTE<br/>Class Balancing"]
    D --> E["Model Training<br/>(4 Models)"]
    E --> F["Best Model<br/>Selection"]
    F --> G["Saved Pipeline<br/>(best_model.pkl + scaler.pkl)"]
    G --> H["Flask API<br/>/predict"]
    H --> I["Risk Level<br/>+ Recommendation"]
```

### Step-by-Step Data Flow

#### Step 1 — Data Preparation ([data_preparation.py](file:///d:/projects/arm2/models/data_preparation.py))

**Datasets loaded:**
- `olist_customers_dataset.csv` — Customer info + state
- `olist_orders_dataset.csv` — Order timestamps + status
- `olist_order_items_dataset.csv` — Line items + prices
- `olist_order_payments_dataset.csv` — Payment details
- `olist_order_reviews_dataset.csv` — Review scores + comments
- `olist_products_dataset.csv` — Product metadata

**Churn Definition:**
> A customer is **churned** if their last purchase was more than **90 days** before the maximum date in the dataset. Only customers with **2+ orders** are considered.

```
churned = 1  if  (max_date − last_order_date) > 90 days
churned = 0  otherwise
```

#### Step 2 — Feature Engineering (49 Features)

| Category | Count | Key Features |
|----------|-------|-------------|
| Behavioral | 9 | `total_orders`, `total_revenue`, `avg_order_value`, `customer_lifetime_days`, `avg_days_between_orders`, `avg_review_score`, `min_review_score` |
| Temporal | 5 | `preferred_shopping_hour`, `preferred_shopping_day`, `is_weekend_shopper`, `order_hour_variance`, `order_month_diversity` |
| Product | 5 | `category_diversity`, `avg_product_price`, `price_range_preference`, `total_product_categories`, `preferred_category_count` |
| Review Engagement | 3 | `review_submission_rate`, `has_comment_rate`, `avg_review_length` |
| Geographic | 27 | One-hot encoded `customer_state` (Brazilian states) |

#### Step 3 — Class Balancing with SMOTE

**Problem:** The churn dataset is heavily **imbalanced** (most customers are active, few churned).

**SMOTE** (Synthetic Minority Over-sampling Technique) generates synthetic samples for the minority class:

```
x_new = x_i + λ × (x_nn − x_i)
```

Where:
- `x_i` = an existing minority sample
- `x_nn` = a randomly chosen nearest neighbor of `x_i`
- `λ` = random number in [0, 1]

This creates realistic synthetic churned customers by interpolating between real churned examples.

#### Step 4 — Model Training (4 Models Compared)

##### 1. Logistic Regression

**Type:** Linear classifier  
**Math:** Uses the sigmoid function to output a probability:

```
P(churn = 1 | x) = σ(w^T x + b) = 1 / (1 + e^(−(w^T x + b)))
```

**Loss function** (Binary Cross-Entropy):

```
L = −(1/N) Σ [y_i × log(p_i) + (1 − y_i) × log(1 − p_i)]
```

**When to use:** Baseline; works well when features are linearly separable.

##### 2. Random Forest

**Type:** Ensemble of decision trees  
**How it works:**
1. Build `n_estimators = 100` decision trees, each trained on a **random bootstrap sample**
2. Each tree uses a **random subset of features** at each split
3. Final prediction = **majority vote** across all trees

**Split criterion — Gini Impurity:**

```
Gini(D) = 1 − Σ p_k²
```

Where `p_k` = fraction of samples of class `k` in node `D`.

**Why it's strong:** Reduces overfitting through bagging + feature randomness.

##### 3. XGBoost (Extreme Gradient Boosting)

**Type:** Gradient boosted ensemble  
**How it works:**
1. Start with a constant prediction
2. Fit each new tree to the **residuals** (errors) of the previous ensemble
3. Uses **regularization** (L1 + L2) to prevent overfitting

**Objective Function:**

```
Obj = Σ L(y_i, ŷ_i) + Σ Ω(f_k)
```

Where:
- `L` = loss (binary cross-entropy for classification)
- `Ω(f_k) = γT + ½λ||w||²` = regularization (T = number of leaves, w = leaf weights)

**Key hyperparameters:** `max_depth=6`, `learning_rate=0.1`, `n_estimators=100`

##### 4. LightGBM (Light Gradient Boosting Machine)

**Type:** Gradient boosted ensemble (like XGBoost, but faster)  
**Key difference:** Uses **leaf-wise** tree growth instead of **depth-wise** (grows the leaf with the maximum loss reduction first).

**Speed advantages:**
- **Histogram-based splitting** — bins continuous features into discrete buckets
- **Gradient-based One-Side Sampling (GOSS)** — focuses on high-gradient samples
- **Exclusive Feature Bundling (EFB)** — bundles mutually exclusive features

#### Step 5 — Model Selection & Evaluation

**Metrics used:**

| Metric | Formula | Purpose |
|--------|---------|---------|
| **Accuracy** | [(TP + TN) / (TP + TN + FP + FN)](file:///d:/projects/arm2/ecommerce-platform/client/src/pages/Home.tsx#13-126) | Overall correctness |
| **F1-Score** | `2 × (Precision × Recall) / (Precision + Recall)` | Balance precision & recall |
| **AUC-ROC** | Area under the ROC curve | Threshold-independent performance |
| **Precision** | `TP / (TP + FP)` | How many predicted churns are real |
| **Recall** | `TP / (TP + FN)` | How many real churns we catch |

**Selection:** The model with the highest **AUC-ROC** on the test set is automatically saved as [best_model.pkl](file:///d:/projects/arm2/models/best_model.pkl).

**Cross-validation:** 5-fold Stratified K-Fold ensures each fold has the same churn ratio.

#### Step 6 — Inference Pipeline ([churn_prediction_pipeline.py](file:///d:/projects/arm2/models/churn_prediction_pipeline.py))

```mermaid
graph LR
    Input["Customer Features<br/>(JSON)"] --> Scale["StandardScaler<br/>(if Logistic Reg.)"]
    Scale --> Model["Best Model<br/>.predict_proba()"]
    Model --> Prob["Churn Probability<br/>(0.0 – 1.0)"]
    Prob --> Risk["Risk Classification"]
    Risk --> Action["Actionable<br/>Recommendation"]
```

**Risk Classification:**

| Probability | Risk Level | Action |
|-------------|-----------|--------|
| < 0.3 | 🟢 Low | Continue regular communication |
| 0.3 – 0.7 | 🟡 Medium | Targeted retention campaign |
| > 0.7 | 🔴 High | Immediate intervention (offers, outreach) |

---

## Module 2 — Product Recommendation System

### What It Does

Provides **personalized product recommendations** based on the user's purchase history. Falls back to popular items for new users (cold-start problem).

### Architecture Flow

```mermaid
graph LR
    A["User Visits<br/>Homepage"] --> B["Express Server<br/>Fetches Past Orders"]
    B --> C{"Has Purchase<br/>History?"}
    C -->|Yes| D["Extract Past<br/>Categories"]
    C -->|No| E["Cold-Start<br/>Random Sampling"]
    D --> F["ML Service<br/>/recommend"]
    E --> F
    F --> G["Content-Based<br/>Filtering"]
    G --> H["Return Product IDs"]
    H --> I["Fetch Full Products<br/>from MongoDB"]
    I --> J["Display on<br/>Homepage"]
```

### Models & Mathematics

#### Content-Based Filtering

**Core Idea:** If a user has bought from categories `{A, B, C}`, recommend more products from those same categories.

**Algorithm:**
1. Extract the user's **past purchase categories** from their order history
2. Filter the product catalog: `products_df[category ∈ past_categories]`
3. Randomly sample `n` products from the filtered set (introduces **exploration**)
4. If not enough products in preferred categories, **pad** with random items from the full catalog

**Mathematical Basis — Category Similarity:**

The similarity between a candidate product and the user profile is essentially a **set membership check** (a simplified form of Jaccard similarity):

```
sim(product, user) = 1  if product.category ∈ user.past_categories
                   = 0  otherwise
```

In a more advanced system, this would use cosine similarity on TF-IDF vectors, but the current implementation uses category-level matching which is computationally efficient and interpretable.

#### Cold-Start Problem

**What:** New users have no purchase history, so content-based filtering can't work.

**Solution:** Random sampling from the entire product catalog — serves as **exploration** to learn user preferences.

```
Strategy = "Content-Based"  if  len(past_categories) > 0
         = "Cold-Start Popularity"  otherwise
```

#### Why Random Sampling (Not Ranking)?

Random sampling from preferred categories acts as **exploration-exploitation tradeoff**:
- **Exploitation:** Only samples from categories the user has shown interest in
- **Exploration:** Random selection within those categories introduces variety

---

## Module 3 — NLP Auto-Reply (Review Response Generator)

### What It Does

Generates **natural, context-aware** automated replies to customer reviews. Understands negation, multi-aspect reviews, emojis, and produces human-like responses.

### Architecture Flow

```mermaid
graph LR
    A["Customer Review<br/>(Raw Text)"] --> B["Preprocessing<br/>Pipeline"]
    B --> C["'review: cleaned text'"]
    C --> D["Flan-T5 Encoder<br/>(Bidirectional)"]
    D --> E["T5 Decoder<br/>(Autoregressive)"]
    E --> F["Beam Search<br/>+ Sampling"]
    F --> G["Generated Reply"]

    A --> H["Sentiment Analysis<br/>(Rule + Rating)"]
    A --> I["Aspect Extraction<br/>(Keyword Match)"]

    G --> J["Final API Response"]
    H --> J
    I --> J
```

### Step 1 — Preprocessing Pipeline ([preprocessing.py](file:///d:/projects/arm2/ml-service/preprocessing.py))

```mermaid
graph LR
    Raw["Raw Review Text"] --> L["1. Lowercase"]
    L --> E["2. Emoji → Text<br/>(😍 → 'smiling face')"]
    E --> SC["3. Remove Special<br/>Characters & URLs"]
    SC --> SP["4. Spell Correction<br/>(TextBlob)"]
    SP --> WS["5. Normalize<br/>Whitespace"]
    WS --> Clean["Clean Text"]
```

**Example:**
```
Input:  "The produt is realy bad, dont buy it 😡"
Step 1: "the produt is realy bad, dont buy it 😡"
Step 2: "the produt is realy bad, dont buy it angry face"
Step 3: "the produt is realy bad, dont buy it angry face"
Step 4: "the product is really bad, don't buy it angry face"
Step 5: "the product is really bad, don't buy it angry face"
```

### Step 2 — Flan-T5 Model Architecture

**Model:** `google/flan-t5-small` (~80M parameters), fine-tuned  
**Type:** Seq2Seq (Sequence-to-Sequence) Transformer

#### How does Flan-T5 work?

The T5 (Text-to-Text Transfer Transformer) model treats **every NLP task** as text-to-text:
- **Input:** `"review: the product is really bad, don't buy it"`
- **Output:** `"We're sorry to hear about your experience. We'd love to make this right..."`

**Architecture — Encoder-Decoder:**

```
┌─────────────────────────────────────────────┐
│               ENCODER                        │
│  Input → Token Embeddings + Position Enc.    │
│  → Multi-Head Self-Attention (bidirectional) │
│  → Feed-Forward Network                      │
│  → Repeat × 8 layers                         │
│  → Encoder Hidden States                     │
└──────────────────┬──────────────────────────┘
                   │
                   ↓
┌──────────────────┴──────────────────────────┐
│               DECODER                        │
│  Output (shifted) → Token Embeddings         │
│  → Masked Self-Attention (causal)            │
│  → Cross-Attention (attends to encoder)      │
│  → Feed-Forward Network                      │
│  → Repeat × 8 layers                         │
│  → Linear → Softmax → Next Token             │
└─────────────────────────────────────────────┘
```

#### Self-Attention Mechanism (Core of Transformers)

The model uses **scaled dot-product attention** to weigh relationships between words:

```
Attention(Q, K, V) = softmax(Q × K^T / √d_k) × V
```

Where:
- `Q` (Query), `K` (Key), `V` (Value) = linear projections of the input
- `d_k` = dimension of the key vectors (for numerical stability)
- The **softmax** produces attention weights — how much each word "attends to" every other word

**Multi-Head Attention** runs this in parallel across `h` heads:

```
MultiHead(Q, K, V) = Concat(head_1, ..., head_h) × W_O
where head_i = Attention(Q × W_Q_i, K × W_K_i, V × W_V_i)
```

### Step 3 — Fine-Tuning Process ([train_flan_t5.py](file:///d:/projects/arm2/ml-service/train_flan_t5.py))

**Training Data:** `training_data.json` — pairs of `{input: "review: ...", output: "reply: ..."}`

**Training Configuration:**
| Parameter | Value |
|-----------|-------|
| Epochs | 6 |
| Batch Size | 8 |
| Learning Rate | 3 × 10⁻⁴ |
| Optimizer | AdamW (weight_decay = 0.01) |
| Scheduler | Linear warmup (10% steps) → linear decay |
| Max Input Length | 128 tokens |
| Max Output Length | 200 tokens |
| Gradient Clipping | max_norm = 1.0 |

**Loss Function — Cross-Entropy with label masking:**

```
L = −(1/N) Σ Σ y_{t,v} × log(p_{t,v})
```

Where:
- `t` = time step (position in the output sequence)
- `v` = vocabulary index
- Padding tokens are masked with `-100` (ignored by PyTorch loss)

**AdamW Optimizer:**

```
m_t = β₁ × m_{t-1} + (1 − β₁) × g_t          (momentum)
v_t = β₂ × v_{t-1} + (1 − β₂) × g_t²         (adaptive LR)
θ_t = θ_{t-1} − lr × (m̂_t / (√v̂_t + ε) + λ × θ_{t-1})
```

Where `λ × θ_{t-1}` is the **decoupled weight decay** term.

### Step 4 — Inference (Beam Search + Sampling)

**Generation Strategy:** Beam Search with Top-k/Top-p sampling

| Parameter | Value | Purpose |
|-----------|-------|---------|
| `num_beams` | 5 | Keep 5 best candidates at each step |
| `temperature` | 0.85 | Controls randomness (lower = more deterministic) |
| `top_k` | 50 | Only sample from top 50 tokens |
| `top_p` | 0.92 | Nucleus sampling — only keep tokens whose cumulative prob ≥ 0.92 |
| `no_repeat_ngram_size` | 3 | Prevent repeating any 3-gram |
| `length_penalty` | 1.0 | Neutral length bias |

**Temperature scaling:**

```
p_i = exp(z_i / T) / Σ exp(z_j / T)
```

- `T < 1` → sharper distribution (more confident)
- `T > 1` → flatter distribution (more diverse)
- `T = 0.85` → slightly sharper than uniform, giving confident but varied replies

### Step 5 — Sentiment Analysis (Hybrid Rule-Based + Rating)

The system derives sentiment from **two signals** and combines them:

1. **Rating-based:** `≥ 4 → positive`, `≤ 2 → negative`, `3 → neutral`
2. **Text-based:** Count positive vs. negative keywords in the review text

**Combination logic:**
| Condition | Sentiment | Confidence |
|-----------|-----------|------------|
| Both positive and negative keywords | Mixed | 0.75 |
| Text and rating agree | Same as both | 0.90 |
| Only text signal present | Text-based | 0.80 |
| Only rating (no keywords) | Rating-based | 0.70 |

### Step 6 — Aspect Extraction (Keyword Matching)

Extracts **which aspects** of the product/service the customer mentioned:

| Aspect | Keywords |
|--------|----------|
| Shipping | shipping, delivery, arrived, late, slow, delayed |
| Quality | quality, durable, broke, broken, defective, material |
| Customer Service | support, help, rude, helpful, staff |
| Price | expensive, overpriced, affordable, value, worth |
| Packaging | packaging, wrapped, box, damaged box, unboxing |

---

## Faculty Q&A Cheat Sheet

### Churn Prediction

**Q: Why not just use one model?**
> We train 4 models (LR, RF, XGBoost, LightGBM) and automatically select the best one by AUC-ROC. This is standard practice — no single model dominates on all datasets.

**Q: Why SMOTE instead of class weights?**
> SMOTE creates synthetic training examples, which gives tree-based models more diverse decision boundaries. Class weights only adjust loss, which can lead to noisier gradients.

**Q: What is AUC-ROC and why use it?**
> AUC-ROC measures how well the model separates classes **across all thresholds**. Unlike accuracy, it's not affected by class imbalance.

**Q: How do you avoid data leakage?**
> We removed features that leak future information (order_velocity_30d, order_velocity_90d, days_since_first_order). All features are computed from data available at prediction time.

### Recommendation System

**Q: Why content-based and not collaborative filtering?**
> Collaborative filtering requires a dense user-item interaction matrix. The Olist dataset has very sparse interactions (most customers buy once), making content-based more reliable.

**Q: How do you handle the cold-start problem?**
> New users with no history get random samples from the full catalog. This serves as exploration — once they make purchases, the system switches to content-based filtering.

**Q: Why random sampling within categories?**
> It introduces an exploration-exploitation tradeoff: we exploit the user's known preferences (preferred categories) while exploring within those categories to surface diverse products.

### NLP Auto-Reply

**Q: Why Flan-T5 and not GPT or BERT?**
> Flan-T5 is a **Seq2Seq** model — it can both understand input AND generate output. BERT is encoder-only (can't generate text). GPT is much larger and expensive. Flan-T5-Small (80M params) is efficient enough to run on a single GPU.

**Q: How does beam search work?**
> At each decoding step, instead of greedily picking the top-1 token, beam search keeps the top-k (k=5) partial sequences. This explores more of the output space and produces higher-quality responses.

**Q: What is temperature in generation?**
> Temperature scales the logits before softmax. Lower temperature (0.85) makes the model more confident/deterministic. Higher temperature makes it more creative but potentially incoherent.

**Q: How does the model understand negation like "I don't like this"?**
> The Flan-T5 encoder uses **bidirectional self-attention** — every word can attend to every other word in the input. The "don't" modifier is linked to "like" through attention weights, so the model learns that "don't like" ≠ "like". The fine-tuning dataset includes explicit negation examples to reinforce this.

**Q: What does the preprocessing pipeline do?**
> 5 steps: (1) Lowercase for consistency, (2) Convert emojis to text so the model understands them, (3) Remove URLs and special chars, (4) Spell correction via TextBlob, (5) Normalize whitespace. This ensures the model sees clean, consistent input.
