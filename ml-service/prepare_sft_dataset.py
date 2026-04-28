import json
import os

OUTPUT_JSON = "structured_training_data.json"
INPUT_JSONL = "focus_training_data.jsonl"

def build():
    new_data = []
    
    # Check if focus jsonl exists
    if not os.path.exists(INPUT_JSONL):
        print(f"Error: {INPUT_JSONL} not found.")
        return
        
    with open(INPUT_JSONL, "r", encoding="utf-8") as f:
        for i, line in enumerate(f):
            if not line.strip(): continue
            pair = json.loads(line)
            review = pair["review"]
            response = pair["response"]
            
            # Simulated ABSA extraction for the training data
            rev_lower = review.lower()
            resp_lower = response.lower()
            
            # Robust sentiment check by inspecting the target response
            has_apology = "sorry" in resp_lower or "apologize" in resp_lower
            if "but" in rev_lower:
                sentiment = "Mixed"
            elif has_apology:
                sentiment = "Negative"
            else:
                sentiment = "Positive"
            
            # Match the nlp_service.py issue mapping
            issue_map = {
                "faded": "Faded",
                "broke": "Broken",
                "late": "Delayed Delivery",
                "damaged": "Damaged",
                "cheap": "Cheap Material",
                "tight": "Sizing too tight",
                "small": "Sizing too small",
                "stitching": "Bad Stitching",
                "loose": "Bad Stitching",
                "not what": "Mismatch",
                "thin": "Cheap Material"
            }
            
            aspects = []
            if "late" in rev_lower or "damaged" in rev_lower or "shipping" in rev_lower or "box" in rev_lower:
                aspects.append("Shipping")
            if "broke" in rev_lower or "cheap" in rev_lower or "faded" in rev_lower or "stitching" in rev_lower or "loose" in rev_lower or "thin" in rev_lower:
                aspects.append("Quality")
                if "faded" in rev_lower: aspects.append("Appearance")
            if "tight" in rev_lower or "small" in rev_lower:
                aspects.append("Sizing")
                
            detailed_aspects = []
            if aspects:
                for asp in aspects:
                    found_issue = None
                    for keyword, issue_text in issue_map.items():
                        if keyword in rev_lower and sentiment in ["Negative", "Mixed"]:
                            found_issue = issue_text
                            break
                    if found_issue:
                        detailed_aspects.append(f"- Aspect: {asp} -> Issue: {found_issue}")
                    else:
                        detailed_aspects.append(f"- Aspect: {asp}")
            else:
                detailed_aspects.append("- None detected")
                
            formatted_aspects = "\n".join(detailed_aspects)
            
            # Reconstruct the EXACT prompt structure expected by the model
            structured_prompt = f"""You are a human-like e-commerce support assistant.

[CRITICAL INSTRUCTION]
You MUST base your response ONLY on the ABSA output below.
If an issue is listed (e.g., "Aspect: Appearance -> Issue: Faded"), you MUST acknowledge and apologize for it.
Ignoring these issues is incorrect.
If you generate a response that contradicts the ABSA output, it is considered WRONG.

[STRICT RULES]
- Do NOT assume or add any information not mentioned in the review
- Do NOT confirm issues as facts ("indeed", "confirmed")
- Only refer to what the user stated

[LOGIC RULES]
- If sentiment is negative -> only apologize + solution
- If sentiment is mixed -> appreciate + apologize
- If sentiment is positive -> only appreciate

[STYLE RULES]
- Use natural phrases like "sorry to hear that [issue] appears to have..."
- Avoid robotic phrases like "we stand behind our products" or "thank you again"
- Keep response 2-3 lines

[POLICY RULES]
- We accept returns within 30 days.
- Full refunds for defective or broken items.
- Free replacements for sizing issues.

[GOAL]
Generate a polite, human-like response addressing ALL issues safely."""
            
            new_data.append({
                "id": i,
                "instruction": structured_prompt,
                "context": f"Review: {review}\nSentiment: {sentiment}\nExtracted Aspects:\n{formatted_aspects}",
                "response": response
            })
            
    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(new_data, f, indent=2)
        
    print(f"Generated {len(new_data)} highly structured instructional pairs into {OUTPUT_JSON}")

if __name__ == "__main__":
    build()
