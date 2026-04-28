"""
ABSA Service — Aspect-Based Sentiment Analysis
Uses:
  1. Fine-tuned DistilBERT sentiment model (trained on Amazon Reviews + e-commerce)
  2. Keyword-based precise issue extraction
  3. Rule-based sentiment override for edge cases
"""
import os, torch
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification


class ABSAService:
    LABEL_MAP = {0: "negative", 1: "neutral", 2: "positive"}
    MIXED_ID  = 1  # model's "neutral" class = our mixed class

    def __init__(self):
        model_path = os.path.join(os.path.dirname(__file__), "sentiment_model")
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        if os.path.exists(model_path):
            print("Loading fine-tuned DistilBERT sentiment model...")
            self.tokenizer = DistilBertTokenizerFast.from_pretrained(model_path)
            self.model     = DistilBertForSequenceClassification.from_pretrained(model_path).to(self.device)
            self.model.eval()
            self.use_ml = True
            print("Sentiment model loaded.")
        else:
            print("WARNING: Sentiment model not found, using rule-based fallback only.")
            self.use_ml = False

        # Zero-shot fallback (only if trained model not present)
        if not self.use_ml:
            from transformers import pipeline
            self.classifier = pipeline(
                "zero-shot-classification",
                model="cross-encoder/nli-distilroberta-base",
                device=0 if torch.cuda.is_available() else -1
            )

        self.aspects = [
            "shipping and delivery",
            "product quality and durability",
            "customer service and support",
            "price and value",
            "packaging and unboxing",
            "visual appearance and color"
        ]

        # Keyword → (aspect_tag, issue_text)
        self.issue_map = {
            "faded":    ("appearance", "Faded"),
            "fade":     ("appearance", "Faded"),
            "washed":   ("appearance", "Faded"),
            "broken":   ("quality",    "Broken"),
            "broke":    ("quality",    "Broken"),
            "late":     ("shipping",   "Delayed Delivery"),
            "weeks":    ("shipping",   "Delayed Delivery"),
            "damaged":  ("shipping",   "Damaged"),
            "crushed":  ("shipping",   "Damaged"),
            "cheap":    ("quality",    "Cheap Material"),
            "thin":     ("quality",    "Cheap Material"),
            "tight":    ("sizing",     "Sizing too tight"),
            "small":    ("sizing",     "Sizing too small"),
            "smaller":  ("sizing",     "Sizing too small"),
            "stitching":("quality",    "Bad Stitching"),
            "loose":    ("quality",    "Bad Stitching"),
            "threads":  ("quality",    "Bad Stitching"),
            "mismatch": ("appearance", "Product Mismatch"),
            "picture":  ("appearance", "Product Mismatch"),
            "plastic":  ("quality",    "Cheap Material"),
            "defective":("quality",    "Defective"),
            "cracked":  ("quality",    "Cracked"),
            "peeling":  ("appearance", "Peeling"),
            "torn":     ("quality",    "Torn"),
            "smells":   ("quality",    "Bad Smell"),
            "rusted":   ("quality",    "Rusted"),
            "wrong":    ("general",    "Wrong Item"),
        }

        self.positive_keywords = [
            "product", "design", "comfortable", "quality", "looks",
            "fit", "color", "packaging", "delivery", "price", "value"
        ]

        # Contrastive markers for mixed detection
        self.contrastive     = ["but", "however", "although", "though", "yet",
                                 "except", "despite", "unfortunately", "sadly"]
        self.explicit_praise = ["good", "great", "nice", "love", "liked", "perfect",
                                 "amazing", "fast", "well", "excellent", "wonderful",
                                 "comfortable", "beautiful", "fantastic", "best"]

    # ─── Sentiment prediction ─────────────────────────────────────────────────
    def _predict_sentiment_ml(self, text: str):
        """Run fine-tuned DistilBERT to get (label_str, confidence)."""
        enc = self.tokenizer(text, return_tensors="pt", truncation=True,
                             padding=True, max_length=64)
        enc = {k: v.to(self.device) for k, v in enc.items()}
        with torch.no_grad():
            out = self.model(**enc)
        probs   = torch.softmax(out.logits, dim=1)[0]
        pred_id = torch.argmax(probs).item()
        return self.LABEL_MAP[pred_id], round(probs[pred_id].item(), 2)

    def analyze_sentiment_and_aspects(self, review_text: str, rating: int) -> tuple:
        """
        Returns (sentiment_str, confidence).
        Priority:
          1. Keyword override rules  (most precise)
          2. Fine-tuned ML model     (domain-trained)
          3. Rating fallback         (safety net)
        """
        text_lower = review_text.lower().strip()

        # ── Rule 1: keyword-based precise override ────────────────────────────
        has_negative_issue  = any(kw in text_lower for kw in self.issue_map)
        has_contrastive     = any(w  in text_lower for w  in self.contrastive)
        has_explicit_praise = any(w  in text_lower for w  in self.explicit_praise)

        # MIXED = praise + contrastive connector + negative issue
        if has_explicit_praise and has_contrastive and has_negative_issue:
            return "mixed", 0.95

        # PURE NEGATIVE = negative keyword, no genuine praise-contrast structure
        if has_negative_issue and not (has_explicit_praise and has_contrastive):
            return "negative", 0.95

        # ── Rule 2: Fine-tuned ML model ───────────────────────────────────────
        if self.use_ml:
            ml_sent, ml_conf = self._predict_sentiment_ml(review_text)
            # model's "neutral" = return as "mixed" for our flow
            if ml_sent == "neutral":
                if rating >= 4: return "positive", 0.8
                if rating <= 2: return "negative", 0.8
                return "mixed", 0.75
            return ml_sent, ml_conf

        # ── Rule 3: Rating fallback ───────────────────────────────────────────
        if rating <= 2: return "negative", 0.8
        if rating >= 4: return "positive", 0.8
        return "neutral",  0.6

    # ─── Legacy: aspect list (kept for API compatibility) ─────────────────────
    def extract_aspects(self, review_text: str) -> list:
        text_lower = review_text.lower()
        found = set()
        for kw, (aspect, _) in self.issue_map.items():
            if kw in text_lower:
                found.add(aspect)
        return sorted(found)

    # ─── Target-aware extraction ──────────────────────────────────────────────
    def extract_target_aware_aspects(self, review_text: str) -> dict:
        text_lower = review_text.lower()

        # Find all negative issues
        negative_issues = []
        seen = set()
        for keyword, (aspect, issue_text) in self.issue_map.items():
            if keyword in text_lower and issue_text not in seen:
                negative_issues.append({
                    "aspect": aspect,
                    "issue":  issue_text,
                    "keyword": keyword
                })
                seen.add(issue_text)

        # Positive target = what the customer praised (not a negative aspect)
        negative_aspects = {ni["aspect"] for ni in negative_issues}
        positive_target  = "product"
        for kw in self.positive_keywords:
            if kw in text_lower:
                if self._keyword_to_aspect(kw) not in negative_aspects:
                    positive_target = kw
                    break

        return {
            "positive_target": positive_target,
            "negative_issues": negative_issues
        }

    def _keyword_to_aspect(self, keyword: str) -> str:
        mapping = {
            "color": "appearance", "looks": "appearance", "design": "appearance",
            "quality": "quality",  "durable": "quality",  "material": "quality",
            "delivery": "shipping","shipping": "shipping", "packaging": "shipping",
            "price": "price",      "value": "price",
            "fit": "sizing",       "comfortable": "sizing",
        }
        return mapping.get(keyword, "general")


if __name__ == "__main__":
    absa = ABSAService()
    tests = [
        ("broken product", 3),
        ("good product but color faded", 3),
        ("amazing product love it", 5),
        ("item arrived damaged do not buy", 1),
        ("nice quality but shipping was late", 3),
        ("worst product ever", 1),
        ("perfect fits great", 5),
    ]
    print("\n=== ABSA TESTS ===")
    for review, rating in tests:
        sent, conf = absa.analyze_sentiment_and_aspects(review, rating)
        ta = absa.extract_target_aware_aspects(review)
        print(f"\n  Review: '{review}' | Rating: {rating}")
        print(f"  Sentiment: {sent} ({conf})")
        print(f"  Negative issues: {ta['negative_issues']}")
