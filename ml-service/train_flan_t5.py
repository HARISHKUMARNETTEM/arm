"""
Flan-T5 Fine-Tuning Script for Review Auto-Reply Generation

Architecture:
    - Model: google/flan-t5-small (Seq2Seq, ~80M params)
    - Input: "review: <cleaned text>"
    - Output: Natural-language reply
    - Training: PyTorch + HuggingFace Transformers, batch training with DataLoader
    - GPU: Auto-detected, falls back to CPU

Usage:
    python train_flan_t5.py
"""

import os
import json
import time
import torch
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, get_linear_schedule_with_warmup

# Fix wandb issues on Windows
os.environ["WANDB_DISABLED"] = "true"
os.environ["TOKENIZERS_PARALLELISM"] = "false"


# ---------------------------------------------------------------------------
# Dataset class
# ---------------------------------------------------------------------------
class ReviewReplyDataset(Dataset):
    """PyTorch dataset for review→reply pairs."""

    def __init__(self, data, tokenizer, max_input_len=128, max_output_len=200):
        self.data = data
        self.tokenizer = tokenizer
        self.max_input_len = max_input_len
        self.max_output_len = max_output_len

    def __len__(self):
        return len(self.data)

    def __getitem__(self, idx):
        item = self.data[idx]

        # Tokenize input (review)
        input_enc = self.tokenizer(
            item["input"],
            max_length=self.max_input_len,
            padding="max_length",
            truncation=True,
            return_tensors="pt",
        )

        # Tokenize output (reply)
        target_enc = self.tokenizer(
            item["output"],
            max_length=self.max_output_len,
            padding="max_length",
            truncation=True,
            return_tensors="pt",
        )

        # Replace padding token ids in labels with -100 (ignored by loss)
        labels = target_enc.input_ids.squeeze()
        labels[labels == self.tokenizer.pad_token_id] = -100

        return {
            "input_ids": input_enc.input_ids.squeeze(),
            "attention_mask": input_enc.attention_mask.squeeze(),
            "labels": labels,
        }


# ---------------------------------------------------------------------------
# Training function
# ---------------------------------------------------------------------------
def train():
    print("=" * 70)
    print("  FLAN-T5 FINE-TUNING — REVIEW AUTO-REPLY GENERATOR")
    print("=" * 70)

    # ---------------------------
    # 1. Device setup
    # ---------------------------
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"\n🖥️  Device: {device}")
    if device.type == "cuda":
        print(f"   GPU: {torch.cuda.get_device_name(0)}")
        print(f"   VRAM: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.1f} GB")

    # ---------------------------
    # 2. Load training data
    # ---------------------------
    data_path = os.path.join(os.path.dirname(__file__), "training_data.json")
    print(f"\n📂 Loading training data from {data_path}...")

    with open(data_path, "r", encoding="utf-8") as f:
        all_data = json.load(f)

    print(f"   Total pairs: {len(all_data)}")

    # Train/Val split (85/15)
    split = int(len(all_data) * 0.85)
    train_data = all_data[:split]
    val_data = all_data[split:]
    print(f"   Train: {len(train_data)} | Val: {len(val_data)}")

    # ---------------------------
    # 3. Load model & tokenizer
    # ---------------------------
    model_name = "google/flan-t5-small"
    print(f"\n🤖 Loading {model_name}...")

    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
    model.to(device)

    param_count = sum(p.numel() for p in model.parameters()) / 1e6
    print(f"   Parameters: {param_count:.1f}M")

    # ---------------------------
    # 4. Create datasets & loaders
    # ---------------------------
    train_dataset = ReviewReplyDataset(train_data, tokenizer)
    val_dataset = ReviewReplyDataset(val_data, tokenizer)

    BATCH_SIZE = 8
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False)

    print(f"\n📦 Batch size: {BATCH_SIZE}")
    print(f"   Train batches: {len(train_loader)}")
    print(f"   Val batches: {len(val_loader)}")

    # ---------------------------
    # 5. Optimizer & scheduler
    # ---------------------------
    NUM_EPOCHS = 9
    LEARNING_RATE = 3e-4

    optimizer = torch.optim.AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=0.01)

    total_steps = len(train_loader) * NUM_EPOCHS
    warmup_steps = int(total_steps * 0.1)  # 10% warmup

    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps=warmup_steps,
        num_training_steps=total_steps,
    )

    print(f"\n⚙️  Epochs: {NUM_EPOCHS}")
    print(f"   Learning rate: {LEARNING_RATE}")
    print(f"   Total steps: {total_steps}")
    print(f"   Warmup steps: {warmup_steps}")

    # ---------------------------
    # 6. Training loop
    # ---------------------------
    print(f"\n{'='*70}")
    print("  STARTING TRAINING")
    print(f"{'='*70}\n")

    best_val_loss = float("inf")
    train_start = time.time()

    for epoch in range(NUM_EPOCHS):
        epoch_start = time.time()

        # --- Train ---
        model.train()
        total_train_loss = 0

        for batch_idx, batch in enumerate(train_loader):
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
                labels=labels,
            )

            loss = outputs.loss
            total_train_loss += loss.item()

            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            scheduler.step()
            optimizer.zero_grad()

            # Progress every 10 batches
            if (batch_idx + 1) % 10 == 0:
                print(f"  Epoch {epoch+1}/{NUM_EPOCHS} | Batch {batch_idx+1}/{len(train_loader)} | Loss: {loss.item():.4f}")

        avg_train_loss = total_train_loss / len(train_loader)

        # --- Validate ---
        model.eval()
        total_val_loss = 0

        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch["input_ids"].to(device)
                attention_mask = batch["attention_mask"].to(device)
                labels = batch["labels"].to(device)

                outputs = model(
                    input_ids=input_ids,
                    attention_mask=attention_mask,
                    labels=labels,
                )
                total_val_loss += outputs.loss.item()

        avg_val_loss = total_val_loss / len(val_loader)
        epoch_time = time.time() - epoch_start

        # GPU memory
        gpu_mem = ""
        if device.type == "cuda":
            mem = torch.cuda.max_memory_allocated() / 1024**3
            gpu_mem = f" | GPU Mem: {mem:.2f} GB"

        print(f"\n  ✅ Epoch {epoch+1}/{NUM_EPOCHS} | "
              f"Train Loss: {avg_train_loss:.4f} | "
              f"Val Loss: {avg_val_loss:.4f} | "
              f"Time: {epoch_time:.1f}s{gpu_mem}\n")

        # Save best model
        if avg_val_loss < best_val_loss:
            best_val_loss = avg_val_loss
            save_path = os.path.join(os.path.dirname(__file__), "flan_t5_review_model")
            os.makedirs(save_path, exist_ok=True)
            model.save_pretrained(save_path)
            tokenizer.save_pretrained(save_path)
            print(f"  💾 Best model saved! (val_loss: {best_val_loss:.4f})")

    total_time = time.time() - train_start
    print(f"\n{'='*70}")
    print(f"  TRAINING COMPLETE!")
    print(f"  Total time: {total_time:.1f}s ({total_time/60:.1f} min)")
    print(f"  Best val loss: {best_val_loss:.4f}")
    print(f"  Model saved to: ./flan_t5_review_model/")
    print(f"{'='*70}")

    # ---------------------------
    # 7. Quick inference test
    # ---------------------------
    print(f"\n{'='*70}")
    print("  QUICK INFERENCE TEST")
    print(f"{'='*70}\n")

    test_reviews = [
        "sentiment: positive | aspects: none | review: I absolutely love this product, it's amazing!",
        "sentiment: negative | aspects: none | review: I don't like this product at all, very disappointing.",
        "sentiment: mixed | aspects: quality, shipping | review: Great quality but shipping was terrible and took 3 weeks.",
        "sentiment: mixed | aspects: quality, appearance | review: This is a good one but the color is faded.",
    ]

    model.eval()
    for review in test_reviews:
        inputs = tokenizer(review, return_tensors="pt", max_length=128, truncation=True).to(device)

        with torch.no_grad():
            outputs = model.generate(
                **inputs,
                max_new_tokens=200,
                num_beams=5,
                temperature=0.8,
                do_sample=True,
                top_k=50,
                top_p=0.9,
                no_repeat_ngram_size=3,
                early_stopping=True,
            )

        reply = tokenizer.decode(outputs[0], skip_special_tokens=True)
        print(f"  Input:  {review}")
        print(f"  Reply:  {reply}")
        print()


if __name__ == "__main__":
    train()
