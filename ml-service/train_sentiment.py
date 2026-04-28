"""
GPU-accelerated sentiment training on Amazon Reviews + e-commerce examples.
RTX 4050: ~3-5 minutes total.
"""
import os, warnings, numpy as np
warnings.filterwarnings("ignore")
import pandas as pd
import torch
from torch.utils.data import Dataset, DataLoader
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification
from torch.optim import AdamW
from sklearn.metrics import classification_report, accuracy_score

SAVE_PATH = os.path.join(os.path.dirname(__file__), 'sentiment_model')
DEVICE    = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Device: {DEVICE}")

# ── 1. Amazon Reviews ─────────────────────────────────────────────────────────
print("Loading Amazon Reviews...")
df = pd.read_csv(
    os.path.join(os.path.dirname(__file__), '../Dataset/Amazon_Reviews.csv'),
    on_bad_lines='skip', encoding='latin-1', engine='python'
)

def parse_stars(r):
    try: return int(str(r).split()[1])
    except: return None

df['stars'] = df['Rating'].apply(parse_stars)
df = df.dropna(subset=['stars', 'Review Text'])
df['stars'] = df['stars'].astype(int)
df['text']  = df['Review Text'].astype(str).str[:128]

# Map: 1-2 → 0 (negative), 3 → 1 (neutral/mixed), 4-5 → 2 (positive)
df['label'] = df['stars'].apply(lambda s: 0 if s <= 2 else (1 if s == 3 else 2))

# Balanced: up to 2000 each
parts = []
for lbl in [0, 1, 2]:
    s = df[df['label'] == lbl]
    parts.append(s.sample(min(2000, len(s)), random_state=42))
df_bal = pd.concat(parts, ignore_index=True)
print(f"Amazon samples: {len(df_bal)} | dist: {df_bal['label'].value_counts().to_dict()}")

# ── 2. E-commerce domain examples ─────────────────────────────────────────────
ECOMM = [
    # Negative (0)
    ("broken product", 0), ("product is broken", 0), ("completely broken when arrived", 0),
    ("item arrived damaged", 0), ("terrible product do not buy", 0),
    ("stopped working after one day", 0), ("color faded after first wash", 0),
    ("packaging was crushed item broken inside", 0), ("cheap material falls apart", 0),
    ("worst purchase ever extremely disappointed", 0), ("stitching is loose and fraying", 0),
    ("very thin cheap plastic feels bad", 0), ("still broken even after replacement", 0),
    ("late delivery very poor quality product", 0), ("wrong color sent not as described", 0),
    ("doesn't work at all waste of money", 0), ("totally defective on arrival", 0),
    ("returned it broke within a week", 0), ("completely fell apart awful quality", 0),
    ("do not order this trash", 0),
    # Neutral/Mixed (1)
    ("good product but color faded", 1), ("nice quality but delivery was late", 1),
    ("love the design but stitching is loose", 1),
    ("great product however packaging was damaged", 1),
    ("amazing quality but size runs small", 1),
    ("beautiful item but color differs from photo", 1),
    ("product is good but arrived very late", 1),
    ("comfortable but material is thin", 1),
    ("good value but plastic clips are cheap", 1),
    ("excellent product but shipping took three weeks", 1),
    ("works well but packaging was torn", 1),
    ("satisfied overall but color is slightly off", 1),
    ("nice design though it arrived late", 1),
    ("fits well but fabric feels cheap", 1),
    ("good product yet could be better quality", 1),
    ("recommend it but delivery was too slow", 1),
    ("okay but color not accurate", 1),
    ("decent although runs smaller than advertised", 1),
    ("pretty good but the zipper broke", 1),
    ("looks nice despite packaging being damaged", 1),
    # Positive (2)
    ("amazing product love it", 2), ("great quality highly recommend", 2),
    ("exactly as described perfect", 2), ("very satisfied fast delivery", 2),
    ("excellent product works perfectly", 2), ("best purchase ever totally happy", 2),
    ("beautiful high quality well made", 2), ("fast shipping great packaging", 2),
    ("five stars will buy again", 2), ("perfect gift arrived quickly", 2),
    ("absolutely love this product", 2), ("top quality exceeded expectations", 2),
    ("fits perfectly looks exactly like the picture", 2),
    ("superb customer service fast delivery", 2),
    ("value for money very happy", 2), ("sturdy well built arrived ahead of schedule", 2),
    ("fantastic quality would recommend to everyone", 2),
    ("love the color and material premium feel", 2),
    ("worked flawlessly right out of the box", 2),
    ("amazing fast delivery and good quality", 2),
]
# Augment 30x to weight e-commerce examples stronger
ecomm_df = pd.DataFrame(ECOMM * 30, columns=['text', 'label'])
print(f"E-commerce samples: {len(ecomm_df)}")

# Combine
df_all = pd.concat([df_bal[['text','label']], ecomm_df], ignore_index=True)
df_all = df_all.sample(frac=1, random_state=42).reset_index(drop=True)
print(f"Total: {len(df_all)}")

# ── 3. Dataset ────────────────────────────────────────────────────────────────
class SentDS(Dataset):
    def __init__(self, texts, labels, tok):
        self.enc    = tok(texts, truncation=True, padding=True, max_length=64)
        self.labels = labels
    def __len__(self): return len(self.labels)
    def __getitem__(self, i):
        item = {k: torch.tensor(v[i]) for k, v in self.enc.items()}
        item['labels'] = torch.tensor(self.labels[i])
        return item

tok = DistilBertTokenizerFast.from_pretrained("distilbert-base-uncased")
split = int(0.9 * len(df_all))
train_ds = SentDS(df_all['text'][:split].tolist(),  df_all['label'][:split].tolist(),  tok)
val_ds   = SentDS(df_all['text'][split:].tolist(),  df_all['label'][split:].tolist(),  tok)
# Large batch = faster on GPU
train_dl = DataLoader(train_ds, batch_size=128, shuffle=True)
val_dl   = DataLoader(val_ds,   batch_size=256)

# ── 4. Model ──────────────────────────────────────────────────────────────────
model = DistilBertForSequenceClassification.from_pretrained(
    "distilbert-base-uncased", num_labels=3
).to(DEVICE)

optimizer = AdamW(model.parameters(), lr=4e-5)

# ── 5. Train 4 epochs ─────────────────────────────────────────────────────────
print("Training on GPU...")
for epoch in range(4):
    model.train()
    total_loss = 0
    for batch in train_dl:
        optimizer.zero_grad()
        out = model(
            input_ids=batch['input_ids'].to(DEVICE),
            attention_mask=batch['attention_mask'].to(DEVICE),
            labels=batch['labels'].to(DEVICE)
        )
        out.loss.backward()
        optimizer.step()
        total_loss += out.loss.item()
    # Validate
    model.eval()
    preds, gts = [], []
    with torch.no_grad():
        for batch in val_dl:
            out = model(
                input_ids=batch['input_ids'].to(DEVICE),
                attention_mask=batch['attention_mask'].to(DEVICE)
            )
            preds.extend(torch.argmax(out.logits, 1).cpu().numpy())
            gts.extend(batch['labels'].numpy())
    print(f"Epoch {epoch+1}/4 | Loss: {total_loss/len(train_dl):.4f} | Val Acc: {accuracy_score(gts, preds):.4f}")

print("\n", classification_report(gts, preds, target_names=['negative','neutral','positive']))

# ── 6. Save ───────────────────────────────────────────────────────────────────
os.makedirs(SAVE_PATH, exist_ok=True)
model.save_pretrained(SAVE_PATH)
tok.save_pretrained(SAVE_PATH)
print(f"\nSaved to: {SAVE_PATH}")

# ── 7. Sanity check ───────────────────────────────────────────────────────────
LBL = {0:'NEGATIVE', 1:'NEUTRAL/MIXED', 2:'POSITIVE'}
tests = [
    ("broken product", "NEGATIVE"),
    ("good product but color faded", "NEUTRAL/MIXED"),
    ("amazing product love it", "POSITIVE"),
    ("item arrived damaged do not buy", "NEGATIVE"),
    ("great quality but packaging was crushed", "NEUTRAL/MIXED"),
    ("worst product ever", "NEGATIVE"),
]
model.eval()
print("\n=== SANITY TESTS ===")
all_pass = True
for text, expected in tests:
    enc = tok(text, return_tensors='pt', truncation=True, max_length=64).to(DEVICE)
    with torch.no_grad():
        out = model(**enc)
    pred_i = torch.argmax(out.logits, 1).item()
    conf   = torch.softmax(out.logits, 1)[0][pred_i].item()
    ok     = "OK" if LBL[pred_i] == expected else "FAIL"
    if ok == "FAIL": all_pass = False
    print(f"  [{ok}] '{text}' => {LBL[pred_i]} ({conf:.2f}) | expected: {expected}")

print(f"\n{'ALL TESTS PASSED' if all_pass else 'SOME TESTS FAILED - may need more epochs'}")
