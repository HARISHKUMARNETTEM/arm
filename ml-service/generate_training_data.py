"""
Expanded Training Data Generator for QLoRA LLM Fine-Tuning
Generates thousands of diverse review → reply pairs for fine-tuning.
Employs combinatorics and synonym replacement for massive augmentation.
"""

import json
import random
import os

# Base high-quality pairs covering edge cases and sentiments
BASE_PAIRS = [
    # Positive / Quality
    {"reviews": ["I absolutely love this product! Best purchase ever.", "This is amazing, I love it so much!"], "aspect": "quality", "sentiment": "positive", "replies": ["Thank you so much for your wonderful feedback! We're thrilled you love your purchase.", "Wow, what a glowing review! We're so happy to hear you love it."]},
    # Fast Shipping
    {"reviews": ["Shipping was super fast, arrived in just 2 days!", "Delivery was incredibly quick."], "aspect": "shipping", "sentiment": "positive", "replies": ["Thank you! We're entirely dedicated to speedy dispatch. Enjoy your product!", "Fast shipping is a priority for us. So glad it arrived early!"]},
    # Negative / Broken
    {"reviews": ["The product arrived completely broken.", "It broke after one use, terrible quality."], "aspect": "quality", "sentiment": "negative", "replies": ["We are deeply sorry about this. Please contact our support team so we can arrange an immediate replacement or full refund.", "This is unacceptable and falls below our standards. Reach out to support immediately so we can fix this for you."]},
    # Negative / Late
    {"reviews": ["Shipping took forever, waited 3 weeks.", "Late delivery, missed my deadline."], "aspect": "shipping", "sentiment": "negative", "replies": ["We sincerely apologize for the shipping delay. We're investigating these logistics issues closely.", "We're extremely sorry for the long wait. Please contact us so we can issue a shipping refund."]},
    # Policy Questions disguised as reviews
    {"reviews": ["It didn't fit me, how do I return this?", "I want to send this back for a refund."], "aspect": "customer service", "sentiment": "neutral", "replies": ["We accept returns within 30 days! Please use the return portal on our website to generate a free shipping label.", "We're sorry it didn't fit perfectly. You are fully eligible for a return within 30 days of delivery."]},
    # Multi-aspect Mixed
    {"reviews": ["Great product quality but the shipping was absolutely terrible and late.", "I love the item itself but delivery took way too long."], "aspect": "quality, shipping", "sentiment": "mixed", "replies": ["We are thrilled you love the product quality! However, we sincerely apologize for the shipping delays. We are currently transitioning to a faster carrier.", "Thank you for praising the product! We hear your frustration regarding delivery speed, and we assure you we're working on improving ship times."]},
]

# Modifiers to dynamically augment the data
ADJECTIVES_POS = ["amazing", "fantastic", "wonderful", "excellent", "superb", "brilliant", "great", "perfect"]
ADJECTIVES_NEG = ["terrible", "awful", "horrible", "disappointing", "bad", "cheap", "useless", "broken"]

def generate_dataset(output_path="training_data.json"):
    dataset = []
    pair_id = 0
    
    # 1. Base combinations
    for group in BASE_PAIRS:
        for review in group["reviews"]:
            for reply in group["replies"]:
                # System prompt formatting required for Instruction-Tuned LLMs (Gemma / Llama)
                instruction = (
                    f"You are a professional empathetic Customer Support AI. "
                    f"Analyze the following review snippet which has sentiment: '{group['sentiment']}' "
                    f"and aspects: '{group['aspect']}'. Write an appropriate reply."
                )
                
                dataset.append({
                    "id": pair_id,
                    "instruction": instruction,
                    "context": f"Customer Review: {review}",
                    "response": reply
                })
                pair_id += 1

    # 2. Synthetic combinatorial explosion for bulk data
    # (Generating ~3,000 valid variations to make the neural net robust)
    print("Generating augmented pairs via combinatorics...")
    for _ in range(3000):
        # Pick positive or negative
        if random.random() > 0.5:
            # Positive
            adj = random.choice(ADJECTIVES_POS)
            item = random.choice(["product", "item", "purchase", "device", "clothing", "accessory"])
            verb = random.choice(["love", "enjoy", "recommend", "praise"])
            review = f"I {verb} this {item}, the quality is {adj}!"
            dynamic_replies = [
                f"We love hearing that your {item} is {adj}! Thanks for sharing your experience.",
                f"It's great to know you're happy with the {item}. We always aim for {adj} quality!",
                f"Thank you! We're thrilled that the {adj} quality stood out to you."
            ]
            reply = random.choice(dynamic_replies)
            sentiment = "positive"
            aspect = "quality"
        else:
            # Negative
            adj = random.choice(ADJECTIVES_NEG)
            item = random.choice(["product", "item", "purchase", "device", "clothing", "accessory"])
            verb = random.choice(["hate", "dislike", "regret", "can't stand"])
            review = f"I {verb} this {item}, the quality is {adj} and I am unhappy."
            dynamic_replies = [
                f"We're deeply sorry to hear the {item} was {adj}. This isn't the experience we want for you—please let us make it right.",
                f"I apologize that the {item} turned out to be {adj}. Please reach out so we can arrange a refund or replacement for you.",
                f"That is completely unacceptable. We investigate {adj} quality reports seriously. Please contact our support team immediately."
            ]
            reply = random.choice(dynamic_replies)
            sentiment = "negative"
            aspect = "quality, customer service"

        instruction = (
            f"You are a professional empathetic Customer Support AI. "
            f"Analyze the following review snippet which has sentiment: '{sentiment}' "
            f"and aspects: '{aspect}'. Write an appropriate reply."
        )

        dataset.append({
            "id": pair_id,
            "instruction": instruction,
            "context": f"Customer Review: {review}",
            "response": reply
        })
        pair_id += 1

    random.seed(42)
    random.shuffle(dataset)

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(dataset, f, indent=2)

    print(f"✅ Generated {len(dataset)} robust training pairs!")
    print(f"   Saved to: {os.path.abspath(output_path)}")

if __name__ == "__main__":
    generate_dataset()
