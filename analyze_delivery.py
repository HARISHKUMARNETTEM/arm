
import pandas as pd
import os

try:
    file_path = r'd:\sem-6\ML\Project\Dataset\olist_orders_dataset.csv'
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        exit(1)

    df = pd.read_csv(file_path)
    
    # ensure columns exist
    if 'order_purchase_timestamp' not in df.columns or 'order_delivered_customer_date' not in df.columns:
        print("Required columns not found")
        exit(1)

    df['order_purchase_timestamp'] = pd.to_datetime(df['order_purchase_timestamp'])
    df['order_delivered_customer_date'] = pd.to_datetime(df['order_delivered_customer_date'])

    # Filter out nulls
    df = df.dropna(subset=['order_purchase_timestamp', 'order_delivered_customer_date'])

    df['delivery_days'] = (df['order_delivered_customer_date'] - df['order_purchase_timestamp']).dt.days

    # Filter out weird negative values or extremely long ones if any (basic cleaning)
    df = df[df['delivery_days'] >= 0]

    min_days = df['delivery_days'].min()
    max_days = df['delivery_days'].max()
    avg_days = df['delivery_days'].mean()
    p95_days = df['delivery_days'].quantile(0.95)

    print(f"Min: {min_days}")
    print(f"Max: {max_days}")
    print(f"Avg: {avg_days}")
    print(f"95th Percentile: {p95_days}")

except Exception as e:
    print(f"Error: {e}")
