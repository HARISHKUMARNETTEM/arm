"""
Neural Collaborative Filtering (NCF) Training - Recommender System
Architects and trains a Two-Tower Deep Learning model mapping Users and Products 
into a shared embedding space using the Brazilian E-Commerce dataset.
"""

import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import pandas as pd
import numpy as np

# 1. Device Configuration
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f"Training on: {device}")

# 2. Architecture Definition
class NCF(nn.Module):
    """
    Two-Tower Architecture:
    Tower 1: User Embeddings
    Tower 2: Item Embeddings
    Merged into a Multi-Layer Perceptron (MLP) for probability scoring.
    """
    def __init__(self, num_users, num_items, embed_size=32):
        super(NCF, self).__init__()
        self.user_embedding = nn.Embedding(num_users, embed_size)
        self.item_embedding = nn.Embedding(num_items, embed_size)
        
        self.mlp = nn.Sequential(
            nn.Linear(embed_size * 2, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, 1),
            nn.Sigmoid()
        )

    def forward(self, user_indices, item_indices):
        user_emb = self.user_embedding(user_indices)
        item_emb = self.item_embedding(item_indices)
        vector = torch.cat([user_emb, item_emb], dim=-1)
        return self.mlp(vector).squeeze()

# 3. Dataset Preparation with Implicit Feedback & Negative Sampling
class InteractionDataset(Dataset):
    def __init__(self, df, num_users, num_items, num_negatives=2):
        self.users = df['user_idx'].values
        self.items = df['item_idx'].values
        self.num_items = num_items
        self.num_negatives = num_negatives
        print("Dataset generating negative samples...")

    def __len__(self):
        # Return length including negative samples
        return len(self.users) * (self.num_negatives + 1)

    def __getitem__(self, idx):
        # Implicit feedback: 1 for purchased, 0 for not purchased
        base_idx = idx // (self.num_negatives + 1)
        sub_idx = idx % (self.num_negatives + 1)

        user = self.users[base_idx]
        
        if sub_idx == 0:
            # Positive sample
            item = self.items[base_idx]
            label = 1.0
        else:
            # Negative sample (random item the user didn't buy here)
            item = np.random.randint(0, self.num_items)
            label = 0.0

        return torch.tensor(user, dtype=torch.long), \
               torch.tensor(item, dtype=torch.long), \
               torch.tensor(label, dtype=torch.float32)

def train_recommender():
    # Load raw interaction data
    items_path = os.path.join("..", "Dataset", "olist_order_items_dataset.csv")
    orders_path = os.path.join("..", "Dataset", "olist_orders_dataset.csv")
    
    if not os.path.exists(items_path):
        print(f"Dataset path not found: {items_path}")
        return

    print("Loading datasets...")
    items_df = pd.read_csv(items_path)
    orders_df = pd.read_csv(orders_path)
    
    # Merge to get customer_id mapped to product_id
    interactions = items_df.merge(orders_df[['order_id', 'customer_id']], on='order_id')
    interactions = interactions[['customer_id', 'product_id']].drop_duplicates()
    
    # Map raw IDs to contiguous neural integers
    user_mapping = {id: idx for idx, id in enumerate(interactions['customer_id'].unique())}
    item_mapping = {id: idx for idx, id in enumerate(interactions['product_id'].unique())}
    
    interactions['user_idx'] = interactions['customer_id'].map(user_mapping)
    interactions['item_idx'] = interactions['product_id'].map(item_mapping)
    
    num_users = len(user_mapping)
    num_items = len(item_mapping)
    print(f"Matrix Dimension -> Users: {num_users} | Items: {num_items}")

    # Build Dataloader
    dataset = InteractionDataset(interactions, num_users, num_items, num_negatives=4)
    dataloader = DataLoader(dataset, batch_size=2048, shuffle=True, num_workers=0)
    
    # Initialize Architecture
    model = NCF(num_users, num_items, embed_size=32).to(device)
    criterion = nn.BCELoss() # Binary Cross Entropy for Probability (Bought/Not Bought)
    optimizer = optim.Adam(model.parameters(), lr=0.005)
    
    # Fast Demo Training Loop
    epochs = 3
    print("Beginning Training Loop...")
    for epoch in range(epochs):
        model.train()
        total_loss = 0
        for batch_i, (u, i, labels) in enumerate(dataloader):
            u, i, labels = u.to(device), i.to(device), labels.to(device)
            
            optimizer.zero_grad()
            predictions = model(u, i)
            loss = criterion(predictions, labels)
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            
        print(f"Epoch [{epoch+1}/{epochs}] | Loss: {total_loss/len(dataloader):.4f}")
        
    # Save the Neural Embeddings
    os.makedirs("models", exist_ok=True)
    torch.save(model.state_dict(), "models/ncf_model.pth")
    
    # Save the Mappings so Inference knows which ID is which
    import pickle
    with open("models/mappings.pkl", "wb") as f:
        pickle.dump({'user_mapping': user_mapping, 'item_mapping': item_mapping}, f)
        
    print("✅ Neural Collaborative Filtering model successfully trained and saved!")

if __name__ == "__main__":
    train_recommender()
