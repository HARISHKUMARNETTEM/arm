"""
Data Preparation for Customer Churn Prediction - Enhanced with 49 Features
Loads, merges, and prepares the Olist dataset for modeling
Removed: avg_estimated_duration, total_payment_value, total_freight, order_velocity_30d, order_velocity_90d, days_since_first_order, avg_product_weight
Added: 5 temporal + 5 product + 3 review engagement features (removed 4 features)
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

import os

# Configuration
CHURN_THRESHOLD_DAYS = 90  # 3 months
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, '..', 'Dataset')

print("="*80)
print("CUSTOMER CHURN PREDICTION - DATA PREPARATION (50 FEATURES)")
print(f"Working Directory: {BASE_DIR}")
print("="*80)

# ============================================================================
# 1. LOAD ALL DATASETS
# ============================================================================
print("\n[1/7] Loading datasets (49 features)...")

def load_csv(filename):
    return pd.read_csv(os.path.join(DATASET_PATH, filename))

df_customers = load_csv('olist_customers_dataset.csv')
df_orders = load_csv('olist_orders_dataset.csv')
df_order_items = load_csv('olist_order_items_dataset.csv')
df_payments = load_csv('olist_order_payments_dataset.csv')
df_reviews = load_csv('olist_order_reviews_dataset.csv')
df_products = load_csv('olist_products_dataset.csv')

print(f"✓ Loaded {len(df_customers):,} customers")
print(f"✓ Loaded {len(df_orders):,} orders")
print(f"✓ Loaded {len(df_order_items):,} order items")
print(f"✓ Loaded {len(df_products):,} products")

# ============================================================================
# 2. PREPARE ORDER DATA
# ============================================================================
print("\n[2/7] Preparing order data...")

# Convert timestamps
df_orders['order_purchase_timestamp'] = pd.to_datetime(df_orders['order_purchase_timestamp'])
df_orders['order_delivered_customer_date'] = pd.to_datetime(df_orders['order_delivered_customer_date'])
df_orders['order_estimated_delivery_date'] = pd.to_datetime(df_orders['order_estimated_delivery_date'])

# Filter delivered orders
df_orders_delivered = df_orders[df_orders['order_status'] == 'delivered'].copy()
print(f"✓ Filtered to {len(df_orders_delivered):,} delivered orders")

# Get max date
max_date = df_orders['order_purchase_timestamp'].max()
print(f"✓ Latest order date: {max_date.date()}")

# ============================================================================
# 3. DEFINE CHURN AT CUSTOMER LEVEL
# ============================================================================
print(f"\n[3/7] Defining churn (threshold: {CHURN_THRESHOLD_DAYS} days)...")

# Merge orders with customers to get customer_unique_id
df_orders_with_customers = df_orders_delivered.merge(
    df_customers[['customer_id', 'customer_unique_id', 'customer_state']], 
    on='customer_id'
)

# Get customer-level order history
customer_order_history = df_orders_with_customers.groupby('customer_unique_id').agg({
    'order_id': 'count',
    'order_purchase_timestamp': ['min', 'max']
}).reset_index()

customer_order_history.columns = ['customer_unique_id', 'total_orders', 'first_order_date', 'last_order_date']

# Filter customers with 2+ orders
customer_order_history = customer_order_history[customer_order_history['total_orders'] >= 2].copy()
print(f"✓ Customers with 2+ orders: {len(customer_order_history):,}")

# Calculate days since last order and define churn
customer_order_history['days_since_last_order'] = (max_date - customer_order_history['last_order_date']).dt.days
customer_order_history['churned'] = (customer_order_history['days_since_last_order'] > CHURN_THRESHOLD_DAYS).astype(int)

churn_rate = customer_order_history['churned'].mean()
print(f"✓ Churn rate: {churn_rate*100:.2f}% ({customer_order_history['churned'].sum():,}/{len(customer_order_history):,})")

# ============================================================================
# 4. MERGE ALL DATA
# ============================================================================
print("\n[4/7] Merging datasets...")

# Filter to only customers we're analyzing
eligible_customers = customer_order_history['customer_unique_id'].unique()

# Merge with ALL orders first to get customer_unique_id
df_orders_all_customers = df_orders.merge(
    df_customers[['customer_id', 'customer_unique_id', 'customer_state']], 
    on='customer_id',
    how='left'
)

# NOW filter
df_analysis = df_orders_all_customers[df_orders_all_customers['customer_unique_id'].isin(eligible_customers)].copy()

# Merge with order items
df_analysis = df_analysis.merge(
    df_order_items.groupby('order_id').agg({
        'order_item_id': 'count',
        'price': 'sum',
        'product_id': lambda x: list(x)  # Keep product IDs for later
    }).rename(columns={'order_item_id': 'items_count'}).reset_index(),
    on='order_id',
    how='left'
)

# Merge with reviews
df_analysis = df_analysis.merge(
    df_reviews[['order_id', 'review_score', 'review_comment_message']],
    on='order_id',
    how='left'
)

# Fill missing reviews with median
df_analysis['review_score'].fillna(df_analysis['review_score'].median(), inplace=True)

print(f"✓ Merged data for {len(eligible_customers):,} customers")

# ============================================================================
# 5. FEATURE ENGINEERING (53 FEATURES)
# ============================================================================
print("\n[5/7] Engineering 53 features...")

features_list = []

for customer_id in eligible_customers:
    customer_data = df_analysis[df_analysis['customer_unique_id'] == customer_id].copy()
    
    # Get churn label
    churned = customer_order_history[customer_order_history['customer_unique_id'] == customer_id]['churned'].values[0]
    
    # ========== BEHAVIORAL FEATURES (9) ==========
    total_orders = len(customer_data)
    total_revenue = customer_data['price'].sum()
    avg_order_value = customer_data['price'].mean()
    
    first_order = customer_data['order_purchase_timestamp'].min()
    last_order = customer_data['order_purchase_timestamp'].max()
    customer_lifetime_days = (last_order - first_order).days
    
    # Order patterns
    total_items = customer_data['items_count'].sum()
    avg_items_per_order = customer_data['items_count'].mean()
    
    # Reviews
    avg_review_score = customer_data['review_score'].mean()
    min_review_score = customer_data['review_score'].min()
    
    # Derived
    order_frequency = total_orders  # Using count as proxy
    avg_days_between_orders = customer_lifetime_days / (total_orders - 1) if total_orders > 1 else 0
    
    # ========== TEMPORAL FEATURES (5) - REMOVED LEAKY FEATURES ==========
    hours = customer_data['order_purchase_timestamp'].dt.hour
    days = customer_data['order_purchase_timestamp'].dt.dayofweek
    months = customer_data['order_purchase_timestamp'].dt.month
    
    preferred_shopping_hour = hours.mode()[0] if len(hours) > 0 else 0
    preferred_shopping_day = days.mode()[0] if len(days) > 0 else 0
    is_weekend_shopper = ((days == 5) | (days == 6)).sum() / total_orders if total_orders > 0 else 0
    order_hour_variance = hours.std() if len(hours) > 1 else 0
    order_month_diversity = months.nunique()
    
    # REMOVED: order_velocity_30d, order_velocity_90d, days_since_first_order (DATA LEAKAGE)
    
    # ========== PRODUCT FEATURES (5) - REMOVED avg_product_weight ==========
    # Get all product IDs for this customer
    all_product_ids = []
    for prod_list in customer_data['product_id'].dropna():
        if isinstance(prod_list, list):
            all_product_ids.extend(prod_list)
    
    customer_products = df_products[df_products['product_id'].isin(all_product_ids)]
    
    if len(customer_products) > 0:
        category_diversity = customer_products['product_category_name'].nunique()
        total_product_categories = category_diversity
        avg_product_price = customer_products['price'].mean() if 'price' in customer_products.columns else 0
        
        # Price range preference
        if avg_product_price < 50:
            price_range_preference = 0
        elif avg_product_price <= 200:
            price_range_preference = 1
        else:
            price_range_preference = 2
        
        # Preferred category count
        category_counts = customer_products['product_category_name'].value_counts()
        preferred_category_count = category_counts.iloc[0] if len(category_counts) > 0 else 0
    else:
        category_diversity = 0
        total_product_categories = 0
        avg_product_price = 0
        price_range_preference = 0
        preferred_category_count = 0
    
    # ========== REVIEW ENGAGEMENT FEATURES (3) ==========
    reviews_with_comments = customer_data['review_comment_message'].notna().sum()
    review_submission_rate = customer_data['review_score'].notna().sum() / total_orders if total_orders > 0 else 0
    has_comment_rate = reviews_with_comments / customer_data['review_score'].notna().sum() if customer_data['review_score'].notna().sum() > 0 else 0
    
    comment_lengths = customer_data[customer_data['review_comment_message'].notna()]['review_comment_message'].str.len()
    avg_review_length = comment_lengths.mean() if len(comment_lengths) > 0 else 0
    
    # ========== GEOGRAPHIC (will be one-hot encoded) ==========
    customer_state = customer_data['customer_state'].iloc[0]
    
    features_list.append({
        'customer_unique_id': customer_id,
        # Behavioral (9)
        'total_orders': total_orders,
        'total_revenue': total_revenue,
        'avg_order_value': avg_order_value,
        'customer_lifetime_days': customer_lifetime_days,
        'order_frequency': order_frequency,
        'avg_days_between_orders': avg_days_between_orders,
        'total_items': total_items,
        'avg_items_per_order': avg_items_per_order,
        'avg_review_score': avg_review_score,
        'min_review_score': min_review_score,
        # Temporal (5) - REMOVED LEAKY FEATURES
        'preferred_shopping_hour': preferred_shopping_hour,
        'preferred_shopping_day': preferred_shopping_day,
        'is_weekend_shopper': is_weekend_shopper,
        'order_hour_variance': order_hour_variance,
        'order_month_diversity': order_month_diversity,
        # Product (5) - REMOVED avg_product_weight
        'category_diversity': category_diversity,
        'avg_product_price': avg_product_price,
        'price_range_preference': price_range_preference,
        'total_product_categories': total_product_categories,
        'preferred_category_count': preferred_category_count,
        # Review Engagement (3)
        'review_submission_rate': review_submission_rate,
        'has_comment_rate': has_comment_rate,
        'avg_review_length': avg_review_length,
        # Geographic
        'customer_state': customer_state,
        # Target
        'churned': churned
    })

df_features = pd.DataFrame(features_list)
print(f"✓ Created 49 features for {len(df_features):,} customers")

# ============================================================================
# 6. PREPARE FINAL DATASET
# ============================================================================
print("\n[6/7] Preparing final dataset...")

# One-hot encode customer_state
df_final = pd.get_dummies(df_features, columns=['customer_state'], prefix='state', drop_first=True)

# Fill any remaining NaN values
df_final.fillna(0, inplace=True)

print(f"✓ Final dataset shape: {df_final.shape}")
print(f"✓ Features: {df_final.shape[1] - 2}")  # Exclude customer_id and churned
print(f"✓ Samples: {df_final.shape[0]:,}")

# ============================================================================
# 7. SAVE PREPARED DATA
# ============================================================================
print("\n[7/7] Saving prepared data...")

# Drop customer_unique_id before saving
df_final_for_model = df_final.drop('customer_unique_id', axis=1)
output_path = os.path.join(BASE_DIR, 'churn_data_prepared.csv')
df_final_for_model.to_csv(output_path, index=False)
print(f"✓ Saved to: {output_path}")

# Save feature names
feature_names = [col for col in df_final_for_model.columns if col != 'churned']
feature_names_path = os.path.join(BASE_DIR, 'feature_names.csv')
pd.DataFrame({'feature': feature_names}).to_csv(feature_names_path, index=False)
print(f"✓ Saved feature names to: {feature_names_path}")
print(f"✓ Total features: {len(feature_names)}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "="*80)
print("DATA PREPARATION SUMMARY")
print("="*80)
print(f"Total customers analyzed: {len(df_final):,}")
print(f"Total features: {len(feature_names)}")
print(f"  - Behavioral: 9")
print(f"  - Geographic: 27 (one-hot encoded states)")
print(f"  - Temporal: 5")
print(f"  - Product: 5")
print(f"  - Review Engagement: 3")
print(f"Churn rate: {df_final['churned'].mean()*100:.2f}%")
print(f"  - Churned: {df_final['churned'].sum():,}")
print(f"  - Active: {(df_final['churned']==0).sum():,}")
print(f"\nChurn threshold: {CHURN_THRESHOLD_DAYS} days (3 months)")
print(f"Dataset date range: {first_order.date()} to {max_date.date()}")
print("="*80)
print("\n✓ Data preparation complete! Ready for model training.\n")
