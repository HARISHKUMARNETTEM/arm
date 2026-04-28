# Enhancing Customer Retention via Hybrid AI: 
# Automated Empathy & Neural Recommendations

Below is the comprehensive 12-slide content engineered for your academic research presentation.

---

## Slide 1: Title Slide
**Title:** Mitigating E-Commerce Churn: An Integrated Architecture for LLM-Driven Auto-Replies and Neural Recommendations  
**Subtitle:** Transforming Unstructured Feedback into Customer Retention  
**Presenter:** [Your Name]  
**Key Visual:** A professional high-level diagram showing a frustrated customer transforming into a retained customer via an AI funnel.

---

## Slide 2: The Problem Statement (Why are we doing this?)
**Headline:** The Cost of Ignored Feedback and Generic Experiences  
**Content:**
* **The Reality:** 67% of customer churn is preventable if the customer's issue is resolved during their first interaction. Prompt, empathetic responses are critical.
* **The Challenge:** E-commerce platforms scale rapidly. Human support cannot keep up with thousands of reviews across various product metrics. 
* **The Current Flaw:** Traditional systems either ignore reviews or use static "keyword" bots that hallucinate, contradict customers, and ultimately drive them away. Generic recommendation engines push random "popular" items rather than targeted win-back products.

---

## Slide 3: The Proposed Solution
**Headline:** A Unified AI Retention Pipeline  
**Content:**
* **Objective:** Reduce customer churn by actively intercepting negative sentiment and deploying highly targeted personalized retention strategies.
* **Component 1 (NLP Auto-Reply):** A fine-tuned, Large Language Model (LLM) utilizing Retrieval-Augmented Generation (RAG) to instantly produce empathetic, policy-accurate replies without hallucinations.
* **Component 2 (Neural Recommendations):** A Two-Tower Neural Collaborative Filtering (NCF) system that actively detects "Churn-Risk" users and exclusively recommends historically-preferred, 4.5+ star rated products to win them back.

---

## Slide 4: Data Preprocessing & Cleaning 
**Headline:** Refining the Raw Data (Garbage In, Garbage Out)  
**Content:**
* **Emoji Handling:** Converted unstructured emojis into contextual semantic text (e.g., 😡 becomes "angry", 😍 becomes "love") to preserve emotional bandwidth for the neural network.
* **Spell Check & Normalization:** Applied regex-driven spelling correction and standardized text to lowercase, eliminating noise and reducing vocabulary sparsity.
* **Tokenization:** Text is sliced into discrete tokens padded and truncated to a strict 256-sequence length to optimize memory efficiency on GPU hardware.

---

## Slide 5: Feature Extraction & Aspect Investigation
**Headline:** Moving Beyond Simple Keywords  
**Content:**
* **Old Method (Rule-Based):** Looking strictly for words like "broken" or "late". Highly fragile and fails on sarcasm or complex syntax.
* **New Method (Transformer Zero-Shot Classification):** We utilized a HuggingFace cross-encoder pipeline (`nli-distilroberta-base`) to perform mathematical Aspect-Based Sentiment Analysis (ABSA).
* **Execution:** Instead of reading words, the model reads the *semantic vector space* to automatically extract aspects like *Shipping*, *Quality*, or *Customer Service*, returning confidence probabilities for each.

---

## Slide 6: Architecture of the Auto-Reply NLP System
**Headline:** Instruction-Tuned QLoRA LLM Architecture  
**Content:**
* **Foundation System:** Deployed **TinyLlama-1.1B**, an advanced Causal Language Model.
* **QLoRA Fine-Tuning:** Trained exactly to our domain using Quantized Low-Rank Adaptation (LoRA). The model weights were compressed into 4-bit NormalFloat (NF4), heavily reducing VRAM footprint while isolating the attention matrices for fine-tuning.
* **Prompt Engineering:** Strict system instructions are injected at inference to enforce deep empathy ("*Apologize sincerely, Acknowledge concern, Never contradict*"), completely shifting the model's behavioral alignment.

---

## Slide 7: Eliminating Hallucinations with RAG
**Headline:** Retrieval-Augmented Generation (Grounded AI)  
**Content:**
* **The Problem:** LLMs naturally hallucinate policies (e.g., promising a 100-day refund when the policy is 30 days).
* **The Vector Solution:** We mapped official company policies (Shipping, Returns) into a mathematically searchable **FAISS Vector Database** using `all-MiniLM-L6-v2` dense embeddings.
* **Inference Flow:** When a customer complains about shipping, the RAG engine performs a cosine-similarity search, pulls the exact shipping policy, and directly injects it into the LLM's prompt context—forcing it to reply with total factual accuracy.

---

## Slide 8: Architecture of the Auto-Recommendation System
**Headline:** Neural Collaborative Filtering (Two-Tower Model)  
**Content:**
* **The Matrix Factorization Leap:** Replaced basic pandas set-membership matching with Deep Learning.
* **Architecture (`NCF` PyTorch Class):** 
  * Built an Embedding Layer mapping 98,666 users and 32,951 products into a dense 32-dimensional vector space.
  * Concatenated both "towers" (User Vector + Item Vector) into a Multi-Layer Perceptron (MLP) with ReLU activations and Dropout layers.
* **Training Mechanism:** Trained using Binary Cross-Entropy (BCE) Loss with synthesized negative sampling (penalizing the network for predicting products the user ignored).

---

## Slide 9: The Anti-Churn Retention Strategy
**Headline:** Dynamically Altering Recommendations based on User State  
**Content:**
* **Healthy Flow:** For standard users, the Neural Network performs broad content-based exploration to maximize cart size.
* **The Churn Intervention Trigger:** If a user expresses negative sentiment (detected by the ABSA pipeline), the `is_churn_risk` flag is engaged.
* **Retention Logic:** The Recommender abandons random exploration. It intercepts the user's historical category preferences and **strictly filters for >4.5 star average-rating products**, deliberately showing them only the highest-quality, proven items to restore brand trust.

---

## Slide 10: Model Comparisons & Justifications
**Headline:** Why This Architecture? (Model Analysis)  
**Content:**
* **Seq2Seq (Flan-T5) vs. Causal LM (TinyLlama):** Flan-T5 proved effective for simple translations, but Causal LLMs (Llama) drastically outperformed it in conversational fluidity, empathetic alignment, and multi-turn instruction following.
* **Jaccard Similarity vs. Two-Tower Embeddings:** Standard similarity cannot learn non-linear relationships. The Two-Tower MLP captures deep latent behaviors (e.g., users who buy hardware often buy specific niche software) achieving lower Log-Loss.

---

## Slide 11: Real-World Output & Results
**Headline:** System Execution in Practice  
**Content:**
* **Input Example:** *"The TV is decent but delivery took 3 weeks. Absolutely horrible logistics."*
* **Pipeline Execution:** 
  1. ABSA detects `Sentiment: Negative`, `Aspect: Shipping`.
  2. RAG fetches the *Shipping Delay Compensation Policy*.
  3. LLM Generates: *"I sincerely apologize for the unacceptable 3-week delay. I completely understand your frustration regarding our logistics. As per our policy, I have issued a 15% shipping refund to your account."*
  4. Platform immediately recommends 5-star Electronics to the user to win back their trust.

---

## Slide 12: Conclusion & Future Scope
**Headline:** A Scalable Foundation for E-Commerce  
**Content:**
* **Conclusion:** By bridging advanced Transformer-based NLP with Deep-Learning Recommendation techniques, we successfully transform negative user experiences into active retention strategies.
* **Future Work:**
  * Implement active Reinforcement Learning from Human Feedback (RLHF) where customer support agents "upvote/downvote" AI replies to structurally improve the QLoRA weights over time.
  * Integrate Real-Time streaming data (Kafka) so recommendations update milisecond-to-milisecond based on cursor hovers rather than just finalized purchases.
