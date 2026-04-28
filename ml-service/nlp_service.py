"""
NLP Review Response Generator - QLoRA Fine-Tuned TinyLlama
TARGET-AWARE ARCHITECTURE:
    Input -> Preprocessing -> Target-Aware ABSA -> Structured Prompt -> LLM -> Validator -> Reply
"""

import os, re, time, torch
from transformers import AutoTokenizer, AutoModelForCausalLM, BitsAndBytesConfig
from peft import PeftModel
from preprocessing import preprocess
from absa_service import ABSAService
from rag_service import PolicyRAGService


class ReviewResponseGenerator:
    """Generates dynamic AI-powered responses to customer reviews."""

    SUPPORT_EMAIL = "support@arc-store.com"
    SUPPORT_PHONE = "1-800-ARC-HELP"
    SYS_TAG = "<|system|>"
    USR_TAG = "<|user|>"
    AST_TAG = "<|assistant|>"
    EOS_TAG = "</s>"

    def __init__(self, model_path=None):
        print("Loading Advanced QLoRA NLP Model (TinyLlama)...")
        start = time.time()
        if model_path is None:
            model_path = os.path.join(os.path.dirname(__file__), "qlora_finetuned_autoreply", "final")
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        base_model_name = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"
        self.tokenizer = AutoTokenizer.from_pretrained(base_model_name)
        bnb_config = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.float16)
        base_model = AutoModelForCausalLM.from_pretrained(base_model_name, quantization_config=bnb_config, device_map="auto")
        if os.path.exists(model_path):
            self.model = PeftModel.from_pretrained(base_model, model_path)
            print(f"LoRA Adapters loaded from {model_path}")
        else:
            print("WARNING: LoRA adapters not found - using base model")
            self.model = base_model
        self.model.eval()
        self.absa = ABSAService()
        self.rag = PolicyRAGService()
        self.praise_words = ["glad","great","happy","love","wonderful","thrilled","delighted","pleased","fantastic"]
        self.apology_words = ["sorry","apologize","apologies","make this right","regret"]
        print(f"Neural model ready in {time.time()-start:.2f}s")
    # ----------------------------------------------------------------
    # TARGET-AWARE PROMPT BUILDER
    # ----------------------------------------------------------------
    def _build_prompt(self, cleaned, sentiment, target_aware, rag_context):
        """Build TARGET-AWARE prompt with explicit positive/negative separation."""
        positive_target = target_aware.get("positive_target", "product")
        negative_issues = target_aware.get("negative_issues", [])
        NL = chr(10)
        
        if sentiment == "negative":
            allow_appreciation = False
        else:
            allow_appreciation = True

        # ABSA block: WHO is positive/negative about WHAT
        absa_lines = []
        if sentiment == "mixed" or sentiment == "positive":
            absa_lines.append(f"Positive Target: {positive_target.capitalize()} (overall experience)")
        
        if negative_issues:
            absa_lines.append("Negative Issues:")
            for ni in negative_issues:
                a, i = ni['aspect'].lower(), ni['issue'].lower()
                if a == "appearance" and "faded" in i:
                    phrase = "color has faded"
                elif "broken" in i:
                    phrase = "product is broken"
                elif a == "quality" and "damaged" in i:
                    phrase = "packaging is damaged"
                elif i in a or a in i:
                    phrase = i
                else:
                    phrase = f"{i} {a}"
                absa_lines.append(f"- {phrase}")
        elif sentiment == "negative" and not negative_issues:
            absa_lines.append("Negative Issues:")
            absa_lines.append("- General -> Unspecified complaint")
        absa_block = NL.join(absa_lines)

        # Constraint block (soft)
        if negative_issues:
            issue_names = [ni["issue"] for ni in negative_issues]
            clines = NL.join('  - "' + n + '" is NEGATIVE -> apologize' for n in issue_names)
            constraint = "[CRITICAL APOLOGY RULE]" + NL + "Confirmed NEGATIVE:" + NL + clines + NL + "You MUST apologize for each. WRONG: glad the color faded. CORRECT: sorry to hear the color has faded"
        else:
            constraint = "[TONE RULE]" + NL + "No negative issues. Keep tone purely appreciative."

        support = ""
        if negative_issues:
            support = NL + "[SUPPORT CONTACT] Direct customer to: " + self.SUPPORT_EMAIL + " or " + self.SUPPORT_PHONE

        policy = rag_context if rag_context else "Standard policy applies."

        prompt = (
            self.SYS_TAG + NL
            + "You are a warm, professional e-commerce support agent." + NL
            + "Write as a real person - conversational, caring, specific." + NL + NL
            + f"Allow appreciation: {allow_appreciation}" + NL + NL
            + "[STRICT SENTIMENT RULE]" + NL
            + "If sentiment is NEGATIVE:" + NL
            + "→ Do NOT include any appreciation" + NL
            + "→ Only apologize and offer solution" + NL
            + "If sentiment is MIXED:" + NL
            + "→ Appreciate the product" + NL
            + "→ Apologize for each issue" + NL
            + "If sentiment is POSITIVE:" + NL
            + "→ Only appreciation" + NL + NL
            + "[ISSUE WORDING RULE]" + NL
            + "Use the exact issue phrase extracted from ABSA." + NL
            + "Examples: 'color has faded', 'product is broken'." + NL
            + "Do NOT replace with generic words like 'appearance' or 'quality issue'." + NL + NL
            + "[ABSA OUTPUT]" + NL + absa_block + NL + NL
            + "[CRITICAL INSTRUCTION]" + NL
            + "- Appreciation MUST refer ONLY to the PRODUCT." + NL
            + "- Apology MUST refer ONLY to the NEGATIVE ISSUES." + NL
            + "- NEVER appreciate a negative issue." + NL + NL
            + "[FINAL INSTRUCTION - READ CAREFULLY]" + NL
            + "Generate ONLY the final customer support reply. DO NOT output anything else." + NL
            + "DO NOT explain your reasoning." + NL
            + "DO NOT refer to the review as 'above' or mention 'customer review'." + NL
            + "DO NOT use phrases like 'this statement', 'this paragraph', or 'here is the response'." + NL
            + "Use 'the product' or 'the item' instead of the specific product name." + NL + NL
            + "[RESPONSE LENGTH]" + NL
            + "Maximum 2-3 sentences only." + NL
            + "Avoid long explanations." + NL + NL
            + "[STYLE RULE]" + NL
            + "Use simple, natural, human-like language." + NL
            + "Avoid overly formal phrases like: 'above-mentioned', 'we acknowledge', 'do not hesitate'." + NL
            + "Keep it conversational, like a real support agent." + NL + NL
            + "[NATURAL LANGUAGE RULES]" + NL
            + "- Write like a real human, not a template bot." + NL
            + "- Use customers own words for their issue." + NL
            + "- Avoid: great choice, rest assured, we stand behind, thank you again" + NL + NL
            + "[NO HALLUCINATION] Do NOT invent details not in the review." + NL + NL
            + "[POLICY] " + policy + NL + NL
            + constraint + support + NL + NL
            + "[GOAL] Generate empathetic human-like response addressing ALL issues. Output ONLY the response text." + NL
            + self.EOS_TAG + NL
            + self.USR_TAG + NL
            + "Customer review: " + cleaned + NL
            + self.EOS_TAG + NL
            + self.AST_TAG + NL
        )
        return prompt

    # ----------------------------------------------------------------
    # VALIDATORS
    # ----------------------------------------------------------------
    def _validate_issue_coverage(self, response, negative_issues):
        """Ensure ALL negative issues are addressed."""
        response_lower = response.lower()
        missing = []
        for ni in negative_issues:
            issue_l = ni["issue"].lower()
            kw = ni.get("keyword", "").lower()
            if issue_l not in response_lower and kw not in response_lower:
                missing.append(ni["issue"])
        return missing

    def _has_apology(self, response):
        """Check if response contains apology."""
        rl = response.lower()
        return any(w in rl for w in self.apology_words)

    def _has_praise_on_negative(self, response, negative_issues):
        """Check if praise appears near negative issue keyword."""
        rl = response.lower()
        for ni in negative_issues:
            kw = ni.get("keyword", ni["issue"]).lower()
            if kw not in rl:
                continue
            pos = rl.index(kw)
            window = rl[max(0, pos-40):pos+len(kw)+40]
            if any(pw in window for pw in self.praise_words):
                return True
        return False

    # ----------------------------------------------------------------
    # FALLBACK RESPONSE BUILDER  (research-grade diverse templates)
    # ----------------------------------------------------------------
    def _build_fallback(self, sentiment, target_aware, product_name="your purchase"):
        """Rule-based fallback with diverse, grammatically correct natural templates. No product name used."""
        import random

        ni_list = target_aware.get("negative_issues", [])
        email   = self.SUPPORT_EMAIL
        phone   = self.SUPPORT_PHONE

        # Do not use product name per final instructions
        pname = "the product"

        # Issue phrases — never embed pname to avoid double-verb bug
        def _issue_phrase(ni):
            a, i = ni["aspect"].lower(), ni["issue"].lower()
            if "faded"    in i:                          return "the color has faded"
            if "broken"   in i:                          return "the item arrived broken"
            if "damaged"  in i:                          return "the packaging was damaged"
            if "delayed"  in i or "late" in i:           return "the delivery was delayed"
            if "stitching" in i or "loose" in i:         return "the stitching is coming apart"
            if "small"    in i or "tight" in i:          return "the sizing runs smaller than expected"
            if "mismatch" in i or "picture" in i:        return "the product looks different from the photos"
            if "cheap"    in i or "plastic" in i:        return "the material feels cheap"
            if "smell"    in i:                          return "there is an unpleasant smell"
            return f"the {i}" if i else "this issue"

        issue_phrases = [_issue_phrase(ni) for ni in ni_list]

        # ── POSITIVE ──────────────────────────────────────────────
        if sentiment == "positive":
            templates = [
                f"Thank you so much for your kind words! We're really glad you're happy with {pname} — that means a lot to us!",
                f"We're thrilled to hear you love {pname}! Your satisfaction is what we strive for every day.",
                f"That's wonderful to hear! Thank you for choosing us. We hope you continue to enjoy {pname} and we look forward to serving you again!",
            ]
            return random.choice(templates)

        # ── NEGATIVE ──────────────────────────────────────────────
        if sentiment == "negative":
            if issue_phrases:
                if len(issue_phrases) == 1:
                    issue = issue_phrases[0]
                    templates = [
                        f"We're really sorry to hear that {issue}. Please reach out to our support team at {email} and we'll arrange a replacement or full refund right away.",
                        f"That's not the experience we want for you — we sincerely apologize that {issue}. Please contact us at {email} and we'll make it right immediately.",
                        f"We're so sorry to hear that {issue}. This is completely unacceptable and we want to fix it for you. Please contact {email} or call {phone} and we'll resolve this right away.",
                    ]
                else:
                    issues_joined = ", ".join(issue_phrases[:-1]) + f", and {issue_phrases[-1]}"
                    templates = [
                        f"We're really sorry to hear that {issues_joined}. Please reach out to our support team at {email} and we'll arrange a replacement or full refund right away.",
                        f"We sincerely apologize — {issues_joined}. None of this is acceptable and we want to make it right. Please contact us at {email}.",
                    ]
            else:
                templates = [
                    f"We're really sorry to hear about your experience with {pname}. Please reach out to our support team at {email} and we'll arrange a replacement or full refund right away.",
                    f"That's not the experience we want for you. We sincerely apologize. Please contact us at {email} and we'll make it right immediately.",
                ]
            return random.choice(templates)

        # ── MIXED ─────────────────────────────────────────────────
        if issue_phrases:
            if len(issue_phrases) == 1:
                issue = issue_phrases[0]
                templates = [
                    f"We're glad to hear you're enjoying {pname}! However, we're sorry to hear that {issue}. Please contact us at {email} and we'll help with a replacement.",
                    f"Thank you for the honest feedback! We're happy {pname} met your expectations overall, but we're sorry to hear that {issue}. Reach out at {email} and we'll sort it out.",
                    f"Really glad you're enjoying {pname}! That said, we're sorry that {issue} — that's not up to our standards. Please contact {email} and we'll make it right.",
                ]
            else:
                issues_joined = ", ".join(issue_phrases[:-1]) + f", and {issue_phrases[-1]}"
                templates = [
                    f"We're glad to hear you're enjoying {pname}! However, we're sorry to hear that {issues_joined}. Please contact us at {email} and we'll help.",
                    f"Thank you for the balanced feedback! We're happy {pname} worked for you overall, but we apologize that {issues_joined}. Contact us at {email} and we'll sort it out.",
                ]
        else:
            templates = [
                f"Thank you for your feedback! We're glad {pname} was a positive experience overall. Please reach out at {email} if there's anything we can improve.",
            ]
        return random.choice(templates)

    # ----------------------------------------------------------------
    # RESPONSE CLEANER
    # ----------------------------------------------------------------
    def _clean_response(self, text):
        """Clean generated response."""
        for tag in [self.SYS_TAG, self.USR_TAG, self.AST_TAG, self.EOS_TAG]:
            text = text.replace(tag, "")
        text = re.sub(r"\[.*?\]", "", text)  # remove leftover [TAGS]
        text = re.sub(r"\s+", " ", text).strip()
        # Remove incomplete trailing sentence
        if text and text[-1] not in ".!?":
            last_dot = max(text.rfind("."), text.rfind("!"), text.rfind("?"))
            if last_dot > 0:
                text = text[:last_dot + 1]
        return text.strip()

    # ----------------------------------------------------------------
    # MAIN GENERATION METHOD
    # ----------------------------------------------------------------
    def generate_response(self, review_text, rating=3, product_name="your purchase"):
        """Generate a complete AI response for a customer review."""
        start = time.time()

        # Step 1: Preprocess
        cleaned = preprocess(review_text, correct_spelling=False)
        if not cleaned:
            cleaned = review_text.lower().strip()

        # Step 2: ABSA - sentiment + target-aware aspects
        sentiment, confidence = self.absa.analyze_sentiment_and_aspects(cleaned, rating)
        target_aware = self.absa.extract_target_aware_aspects(cleaned)
        aspects = self.absa.extract_aspects(cleaned)
        negative_issues = target_aware.get("negative_issues", [])

        # Step 3: RAG - retrieve policy context
        rag_context = self.rag.retrieve_context(cleaned)

        # Step 4: Build prompt
        prompt = self._build_prompt(cleaned, sentiment, target_aware, rag_context)

        # ── Research-grade routing ─────────────────────────────────────
        # POSITIVE: LLM adds no value over high-quality diverse templates.
        # Skip inference cost, return instantly with natural response.
        if sentiment == "positive":
            response     = self._build_fallback("positive", target_aware, product_name)
            inference_ms = round((time.time() - start) * 1000, 1)
            return {
                "response":          response,
                "sentiment":         "positive",
                "confidence":        confidence,
                "aspects":           aspects,
                "inference_time_ms": inference_ms,
                "model":             "TinyLlama-1.1B-QLoRA",
                "source_type":       "template_positive",
            }

        # Step 5: Generate with LLM (only for negative / mixed)
        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=768)
        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=80,
                temperature=0.75,
                top_k=40,
                top_p=0.9,
                do_sample=True,
                repetition_penalty=1.2,
                no_repeat_ngram_size=3,
                pad_token_id=self.tokenizer.eos_token_id,
            )

        full_output = self.tokenizer.decode(outputs[0], skip_special_tokens=False)

        # Extract only the assistant response
        if self.AST_TAG in full_output:
            response = full_output.split(self.AST_TAG)[-1]
        else:
            response = full_output[len(self.tokenizer.decode(inputs["input_ids"][0], skip_special_tokens=False)):]

        response = self._clean_response(response)

        # Step 6: Validate
        use_fallback = False
        source_type  = "llm"

        if sentiment == "negative" and any(w in response.lower() for w in ["glad", "so happy", "thrilled"]):
            print("VALIDATOR: Fake appreciation on NEGATIVE -> fallback")
            use_fallback = True

        if negative_issues and not use_fallback:
            if not self._has_apology(response):
                print("VALIDATOR: Missing apology -> fallback")
                use_fallback = True
            if not use_fallback and self._has_praise_on_negative(response, negative_issues):
                print("VALIDATOR: Praise on negative issue -> fallback")
                use_fallback = True
            if not use_fallback:
                missing = self._validate_issue_coverage(response, negative_issues)
                if missing:
                    print(f"VALIDATOR: Missing issues {missing} -> fallback")
                    use_fallback = True

        if not response or len(response) < 15:
            print("VALIDATOR: Response too short -> fallback")
            use_fallback = True

        # Guard: detect LLM instruction-leak (numbered lists, "Approach:", bullets, self-reference)
        if not use_fallback:
            leak_signals = [
                "1.", "2.", "3.", "approach:", "– ", "step ", "instruction",
                "please accept", "detailed insights", "representations",
                "spot anything", "correct them", "providing these", "true representations",
                "any mistakes or errors", "ambiguous"
            ]
            if any(sig in response.lower() for sig in leak_signals):
                print("VALIDATOR: Instruction-leak detected -> fallback")
                use_fallback = True

        # Guard: positive review must contain a warm phrase
        if not use_fallback and sentiment == "positive":
            warm = ["glad", "great", "thrilled", "happy", "wonderful", "thank", "love", "enjoy"]
            if not any(w in response.lower() for w in warm):
                print("VALIDATOR: Positive response lacks warmth -> fallback")
                use_fallback = True

        if use_fallback:
            response    = self._build_fallback(sentiment, target_aware, product_name)
            source_type = "rule_fallback"
        else:
            bad_phrases = [
                "above-mentioned", "we acknowledge", "do not hesitate",
                "once again", "we appreciate your cooperation", "kindly"
            ]
            for phrase in bad_phrases:
                if phrase in response.lower():
                    print(f"VALIDATOR: Robotic phrase detected '{phrase}' -> fallback")
                    response    = self._build_fallback(sentiment, target_aware, product_name)
                    source_type = "rule_fallback"
                    break

        inference_ms = round((time.time() - start) * 1000, 1)

        return {
            "response":          response,
            "sentiment":         sentiment,
            "confidence":        confidence,
            "aspects":           aspects,
            "inference_time_ms": inference_ms,
            "model":             "TinyLlama-1.1B-QLoRA",
            "source_type":       source_type,   # llm | rule_fallback
        }
