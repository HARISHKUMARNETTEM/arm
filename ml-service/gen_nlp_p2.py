"""Phase 2: Append _build_prompt, validators, generate_response to nlp_service.py"""
import os

OUTPUT = os.path.join(os.path.dirname(__file__), "nlp_service.py")

SYS = "<" + "|system|>"
USR = "<" + "|user|>"
AST = "<" + "|assistant|>"
EOS = "<" + "/s>"

code = '''
    # ----------------------------------------------------------------
    # TARGET-AWARE PROMPT BUILDER
    # ----------------------------------------------------------------
    def _build_prompt(self, cleaned, sentiment, target_aware, rag_context):
        """Build TARGET-AWARE prompt with explicit positive/negative separation."""
        positive_target = target_aware.get("positive_target", "product")
        negative_issues = target_aware.get("negative_issues", [])
        NL = chr(10)

        # ABSA block: WHO is positive/negative about WHAT
        absa_lines = []
        if sentiment == "mixed":
            absa_lines.append("Positive Target: " + positive_target.capitalize() + " (overall experience - customer likes this)")
            for ni in negative_issues:
                absa_lines.append("Negative Issue: " + ni["aspect"].capitalize() + " -> " + ni["issue"])
        elif sentiment == "negative":
            for ni in negative_issues:
                absa_lines.append("Negative Issue: " + ni["aspect"].capitalize() + " -> " + ni["issue"])
            if not absa_lines:
                absa_lines.append("Negative Issue: General -> Unspecified complaint")
        else:
            absa_lines.append("Positive Target: " + positive_target.capitalize() + " (customer is satisfied)")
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
            + "[CRITICAL INSTRUCTION]" + NL
            + "- Appreciation MUST refer ONLY to the PRODUCT." + NL
            + "- Apology MUST refer ONLY to the NEGATIVE ISSUES." + NL
            + "- NEVER appreciate a negative issue." + NL + NL
            + "[ABSA OUTPUT]" + NL + absa_block + NL + NL
            + "[RESPONSE STRUCTURE]" + NL
            + "positive: Appreciate the product genuinely." + NL
            + "negative: Apologize for EACH issue, offer solution." + NL
            + "mixed: Appreciate product FIRST, then apologize for EACH issue, offer help." + NL + NL
            + "[NATURAL LANGUAGE RULES]" + NL
            + "- Write like a real human, not a template bot." + NL
            + "- Use customers own words for their issue." + NL
            + "- Keep 2-3 sentences, warm and conversational." + NL
            + "- Avoid: great choice, rest assured, we stand behind, thank you again" + NL + NL
            + "[NO HALLUCINATION] Do NOT invent details not in the review." + NL + NL
            + "[POLICY] " + policy + NL + NL
            + constraint + support + NL + NL
            + "[GOAL] Generate empathetic human-like response addressing ALL issues." + NL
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
    # FALLBACK RESPONSE BUILDER
    # ----------------------------------------------------------------
    def _build_fallback(self, sentiment, target_aware):
        """Rule-based fallback if LLM output fails validation."""
        pt = target_aware.get("positive_target", "product")
        ni_list = target_aware.get("negative_issues", [])
        email = self.SUPPORT_EMAIL

        if sentiment == "positive":
            return "Thank you so much for your kind words! We are truly glad you enjoyed the " + pt + " and we look forward to serving you again."

        if sentiment == "negative":
            parts = ["we are sorry to hear about the " + ni["issue"].lower() for ni in ni_list]
            issues_text = " and ".join(parts) if parts else "we are sorry about this"
            return issues_text.capitalize() + ". Please contact our customer support at " + email + " and we will be happy to help with a replacement or refund."

        # mixed
        apology_parts = ["the " + ni["issue"].lower() for ni in ni_list]
        apology_text = " and ".join(apology_parts)
        return "We are glad you liked the " + pt + ", but we are sorry to hear about " + apology_text + ". Please contact our support team at " + email + " and we will make it right for you."

    # ----------------------------------------------------------------
    # RESPONSE CLEANER
    # ----------------------------------------------------------------
    def _clean_response(self, text):
        """Clean generated response."""
        for tag in [self.SYS_TAG, self.USR_TAG, self.AST_TAG, self.EOS_TAG]:
            text = text.replace(tag, "")
        text = re.sub(r"\\[.*?\\]", "", text)  # remove leftover [TAGS]
        text = re.sub(r"\\s+", " ", text).strip()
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

        # Step 5: Generate with LLM
        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=768)
        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=150,
                temperature=0.7,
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

        if negative_issues:
            # Check apology exists
            if not self._has_apology(response):
                print("VALIDATOR: Missing apology -> fallback")
                use_fallback = True

            # Check no praise on negative
            if self._has_praise_on_negative(response, negative_issues):
                print("VALIDATOR: Praise on negative issue -> fallback")
                use_fallback = True

            # Check issue coverage
            missing = self._validate_issue_coverage(response, negative_issues)
            if missing:
                print(f"VALIDATOR: Missing issues {missing} -> fallback")
                use_fallback = True

        if not response or len(response) < 15:
            print("VALIDATOR: Response too short -> fallback")
            use_fallback = True

        if use_fallback:
            response = self._build_fallback(sentiment, target_aware)

        inference_ms = round((time.time() - start) * 1000, 1)

        return {
            "response": response,
            "sentiment": sentiment,
            "confidence": confidence,
            "aspects": aspects,
            "inference_time_ms": inference_ms,
            "model": "TinyLlama-1.1B-QLoRA",
        }
'''

with open(OUTPUT, "a", encoding="utf-8") as f:
    f.write(code)

print(f"Phase 2 appended to {OUTPUT}")
