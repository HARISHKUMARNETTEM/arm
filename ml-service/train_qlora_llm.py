"""
Stage 3: Advanced NLP Model Training (QLoRA)
Trains an Instruction-based LLM (e.g. TinyLlama / Gemma) using Quantized Low-Rank Adaptation (QLoRA)
This fits natively on a 6GB VRAM GPU (RTX 4050).
"""

import os
import torch
import json
from datasets import Dataset
from transformers import (
    AutoModelForCausalLM, 
    AutoTokenizer, 
    BitsAndBytesConfig
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from trl import SFTTrainer, SFTConfig

# We use TinyLlama-1.1B as it fits perfectly on 6GB VRAM even with LoRA overhead
# For an actual paper, you could swap this to "google/gemma-2b"
MODEL_NAME = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"
OUTPUT_DIR = "./qlora_finetuned_autoreply"

def load_dataset(json_path="structured_training_data.json"):
    print("Loading dataset...")
    # Read custom dataset
    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    # Format for Causal LM (Instruction Tuning)
    formatted_data = {"text": []}
    for item in data:
        # Construct standard Prompt format: Instruction + Input -> Output
        prompt = f"<|system|>\n{item['instruction']}</s>\n<|user|>\n{item['context']}</s>\n<|assistant|>\n{item['response']}</s>"
        formatted_data["text"].append(prompt)
        
    return Dataset.from_dict(formatted_data)

def train():
    device_map = "auto"
    
    # 1. Quantization Config for 6GB VRAM
    # Loads the massive LLM backbone in 4-bit precision to save VRAM
    print("Configuring 4-bit bitsandbytes...")
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_use_double_quant=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16
    )
    
    # 2. Load Tokenizer & Model
    print(f"Loading {MODEL_NAME}...")
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    tokenizer.pad_token = tokenizer.eos_token
    
    model = AutoModelForCausalLM.from_pretrained(
        MODEL_NAME,
        quantization_config=bnb_config,
        device_map=device_map,
    )
    
    # Prepare model for PEFT
    model = prepare_model_for_kbit_training(model)
    
    # 3. LoRA Configuration
    # We only train 0.1% of the model parameters (the attention matrices)
    peft_config = LoraConfig(
        r=8,  # Rank
        lora_alpha=16,
        target_modules=["q_proj", "v_proj", "k_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM"
    )
    
    # 4. Load Data
    dataset = load_dataset()
    
    # 5. Training Arguments (Micro-batching for 6GB VRAM)
    training_args = SFTConfig(
        output_dir=OUTPUT_DIR,
        per_device_train_batch_size=1,      # Extremely low batch size to prevent OOM
        gradient_accumulation_steps=8,      # Simulates batch_size=8
        learning_rate=2e-4,
        num_train_epochs=3,                 # Full training run over the 3000 pairs
        logging_steps=10,
        optim="paged_adamw_8bit",           # Memory efficient optimizer
        fp16=False,
        bf16=True if torch.cuda.is_bf16_supported() else False,
        warmup_steps=2,                     # Replaced deprecated warmup_ratio
        lr_scheduler_type="constant",
        save_strategy="epoch",              # Save at end of epochs
        gradient_checkpointing=True,        # Saves massive VRAM by trading compute
        dataset_text_field="text",          # Required for TRL >= 1.0 in SFTConfig
        max_length=256,                     # Required for TRL >= 1.0 in SFTConfig
    )
    
    # 6. Trainer via TRL
    print("Initializing SFT Trainer...")
    trainer = SFTTrainer(
        model=model,
        train_dataset=dataset,
        peft_config=peft_config,
        processing_class=tokenizer,
        args=training_args,
    )
    
    print("Starting QLoRA Fine-Tuning...")
    trainer.train()
    
    # Save the final adapter weights
    print(f"Saving final model adapters to {OUTPUT_DIR}/final...")
    trainer.model.save_pretrained(f"{OUTPUT_DIR}/final")
    tokenizer.save_pretrained(f"{OUTPUT_DIR}/final")
    print("Training Complete!")

if __name__ == "__main__":
    train()
