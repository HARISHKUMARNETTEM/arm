import json
import random
import os

# Define the components of our realistic customer reviews
# Sentiments to generate
# 1. Negative (broken, faded, cheap, late)
# 2. Mixed (good product/bad shipping, good shipping/bad product, nice design/bad material)
# 3. Positive 

POSITIVE_ASPECTS = [
    "delivery was fast", "packaging was great", "the design is nice", 
    "fits perfectly", "very comfortable", "amazing quality", 
    "totally worth the price", "looks fantastic"
]

NEGATIVE_ISSUES = [
    {"issue": "color faded", "aspect": "color", "reviews": [
        "the color faded after one wash", "it looks completely washed out now", "color is not vibrant anymore"
    ]},
    {"issue": "broken", "aspect": "durability", "reviews": [
        "it arrived completely broken", "stopped working after a week", "broke on the first use"
    ]},
    {"issue": "stitching", "aspect": "quality", "reviews": [
        "the stitching is coming off", "threads are loose all over", "poorly stitched"
    ]},
    {"issue": "cheap material", "aspect": "material", "reviews": [
        "the material feels very cheap", "fabric is thin and not durable", "feels like plastic"
    ]},
    {"issue": "sizing", "aspect": "size", "reviews": [
        "size is smaller than expected", "fits way too tight", "sizing chart is inaccurate"
    ]},
    {"issue": "delivery", "aspect": "shipping", "reviews": [
        "arrived way too late", "shipping took weeks", "missed my event because of late delivery"
    ]},
    {"issue": "damaged packaging", "aspect": "shipping", "reviews": [
        "box came completely crushed", "packaging was damaged upon arrival", "shipping box was open"
    ]},
    {"issue": "mismatch", "aspect": "expectation", "reviews": [
        "color is different from what was shown", "looks nothing like the picture", "not what I expected at all"
    ]}
]

# Generate Response Logic
def generate_response(sentiment, positive_part=None, negative_focus=None):
    if sentiment == "positive":
        replies = [
            "Thank you so much! We're thrilled that you loved the product and look forward to serving you again soon.",
            "That's wonderful to hear! We're glad it met your expectations. Thanks for sharing your experience.",
            "Thank you for your feedback! We're glad you found it to be a great purchase.",
            "We appreciate your kind words! Knowing you had a great experience makes our day."
        ]
        return random.choice(replies)
        
    elif sentiment == "negative":
        issue = negative_focus['issue']
        if issue == "color faded":
            return "We're sorry to hear that the color didn't hold up. We strive for high quality—please contact us so we can help with a return or exchange."
        elif issue == "broken":
            return "We're really sorry to hear this. That's definitely not acceptable—please reach out to us immediately so we can arrange a replacement or refund."
        elif issue == "stitching":
            return "We apologize about the stitching issue. That shouldn't happen—please reach out to us so we can resolve this for you immediately."
        elif issue == "cheap material":
            return "We're sorry to hear that the material didn't meet your expectations. We take quality seriously—please contact us so we can assist you with a return or replacement."
        elif issue == "sizing":
            return "We're sorry the sizing didn't work out. Please check our size guide or contact support—we'll be happy to help with an exchange."
        elif issue == "delivery":
            return "We sincerely apologize for the delayed delivery. We will work to improve this experience. Please let us know if you need further assistance."
        elif issue == "damaged packaging":
            return "We apologize for the damaged packaging. We'll work on improving this with our carrier—please contact us if the product itself was affected."
        elif issue == "mismatch":
            return "We're sorry to hear that it didn't match your expectations. We strive for accuracy—please contact us so we can help with a return or exchange."
            
    elif sentiment == "mixed":
        # Acknowledge the positive, apologize for the negative, offer solution
        issue = negative_focus['issue']
        
        pos_ack = random.choice([
            "We're glad you liked the product overall",
            "We appreciate your feedback and are glad you noted some good aspects",
            "Thank you for the positive remarks",
            "It's great to hear about the positives"
        ])
        
        if issue == "delivery":
            return f"{pos_ack}, but we sincerely apologize for the delayed delivery. We are working on speeding up our dispatch times."
        elif issue == "color faded":
            return f"{pos_ack}, but we're sorry to hear about the color fading. That's not the experience we want for you—please reach out to our support team for a replacement."
        elif issue == "sizing":
            return f"{pos_ack}, but we're sorry the sizing didn't meet your expectations. Please contact support—we'll be happy to help with an exchange."
        elif issue == "stitching":
            return f"{pos_ack}, but we're sorry about the stitching issue. That shouldn't happen—please reach out to us so we can resolve this."
        else:
            return f"{pos_ack}, but we apologize for the issue with {issue}. Please contact us so we can make this right for you."

def build_dataset(num_pairs=200):
    dataset = []
    
    # Let's generate a balanced distribution
    for _ in range(num_pairs):
        choice = random.choices(["positive", "negative", "mixed"], weights=[0.2, 0.4, 0.4])[0]
        
        if choice == "positive":
            review = random.choice([
                "Amazing quality, totally worth the price!",
                "Absolutely love it! Will buy again.",
                "Fits perfectly and very comfortable.",
                "Delivery was fast and packaging was great.",
                "The design is gorgeous and it looks fantastic.",
                "I am extremely happy with this purchase."
            ])
            response = generate_response("positive")
            
        elif choice == "negative":
            neg_data = random.choice(NEGATIVE_ISSUES)
            review = random.choice(neg_data["reviews"]).capitalize() + "."
            response = generate_response("negative", negative_focus=neg_data)
            
        elif choice == "mixed":
            pos_part = random.choice([
                "Good product but", "I like the design but", "Nice product but", 
                "The product looks nice but", "Loved the initial fit but", "Fast delivery but"
            ])
            neg_data = random.choice(NEGATIVE_ISSUES)
            neg_part = random.choice(neg_data["reviews"])
            
            review = f"{pos_part} {neg_part}."
            response = generate_response("mixed", negative_focus=neg_data)
            
        # Add small variations to prevent duplicate hash strings
        dataset.append({
            "review": review,
            "response": response
        })
        
    return dataset

if __name__ == "__main__":
    pairs = build_dataset(200)
    
    # Save as JSONL (json lines)
    output_path = "focus_training_data.jsonl"
    with open(output_path, "w", encoding="utf-8") as f:
        for pair in pairs:
            f.write(json.dumps(pair) + "\n")
            
    print(f"Generated {len(pairs)} pairs focusing on mixed sentiments and edge cases.")
    print(f"   Saved to: {os.path.abspath(output_path)}")
