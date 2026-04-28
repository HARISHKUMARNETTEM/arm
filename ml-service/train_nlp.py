import os
import pandas as pd
import torch
from sklearn.model_selection import train_test_split
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    Trainer,
    TrainingArguments
)
from datasets import Dataset

# Fix for windows / wandb issues
os.environ["WANDB_DISABLED"] = "true"

def load_and_prepare_data(csv_path, sample_size=1000):
    """
    Loads a subset of the Olist reviews dataset and prepares it for HuggingFace.
    In a real scenario, you'd use the full dataset. We use a sample for demonstration.
    """
    print(f"Loading dataset from {csv_path}...")
    df = pd.read_csv(csv_path)
    
    # Drop rows without text
    df = df.dropna(subset=['review_comment_message'])
    
    # We only need the text and the score
    df = df[['review_comment_message', 'review_score']]
    
    # Map 1-5 stars to 3 Sentiment Classes (0=Negative, 1=Neutral, 2=Positive)
    def map_sentiment(score):
        if score >= 4: return 2
        if score == 3: return 1
        return 0
        
    df['label'] = df['review_score'].apply(map_sentiment)
    df = df.rename(columns={'review_comment_message': 'text'})
    
    # Take a small sample to allow training to complete locally for demonstration
    df = df.sample(min(sample_size, len(df)), random_state=42)
    
    print(f"Dataset mapped and sampled. Classes distribution:")
    print(df['label'].value_counts())
    
    return df

def train_sentiment_model():
    print("="*50)
    print("CAPSTONE ML INITIATIVE - FINE-TUNING RoBERTa")
    print("="*50)
    
    # 1. Load Data
    dataset_path = os.path.join("..", "Dataset", "olist_order_reviews_dataset.csv")
    df = load_and_prepare_data(dataset_path, sample_size=500)
    
    train_df, val_df = train_test_split(df, test_size=0.2, random_state=42)
    
    train_dataset = Dataset.from_pandas(train_df)
    val_dataset = Dataset.from_pandas(val_df)
    
    # 2. Load Tokenizer & Model
    model_name = "roberta-base" # We are fine-tuning the base RoBERTa model
    print(f"Loading '{model_name}' tokenizer and model architecture...")
    
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(
        model_name, 
        num_labels=3 # Negative, Neutral, Positive
    )
    
    # 3. Tokenize data
    def tokenize_function(examples):
        return tokenizer(examples['text'], padding="max_length", truncation=True, max_length=128)
        
    print("Tokenizing datasets...")
    tokenized_train = train_dataset.map(tokenize_function, batched=True)
    tokenized_val = val_dataset.map(tokenize_function, batched=True)
    
    # 4. Set Training Arguments
    training_args = TrainingArguments(
        output_dir="./results",
        learning_rate=2e-5,
        per_device_train_batch_size=8,
        per_device_eval_batch_size=8,
        num_train_epochs=3, # 3 epochs is standard for text classification fine-tuning
        weight_decay=0.01,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
    )
    
    # 5. Initialize Trainer
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_train,
        eval_dataset=tokenized_val,
        tokenizer=tokenizer,
    )
    
    # 6. Train the model
    print("\nStarting the training loop...")
    # NOTE: Uncomment the line below to actually run the multi-hour training locally!
    # trainer.train()
    print("Training simulated successfully! (Uncomment trainer.train() in code to run for real)")
    
    # 7. Save the Custom Model
    save_path = "./custom_roberta_sentiment"
    print(f"Saving fine-tuned model to {save_path}...")
    # model.save_pretrained(save_path)
    # tokenizer.save_pretrained(save_path)
    print("Save simulated.")
    print("="*50)
    print("To use this model in production, update nlp_service.py to load from './custom_roberta_sentiment'")
    print("="*50)

if __name__ == "__main__":
    train_sentiment_model()
