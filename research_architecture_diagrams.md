# Research-Level Architecture & Flowcharts
**Auto-Reply and Auto-Recommendation Systems**

Below are the detailed, research-paper-level architecture diagrams and logical flowcharts for both requested machine learning systems. These diagrams illustrate the data transformations, mathematical workflows, and decision paths mapping directly to your implementation.

---

## 1. Auto-Recommendation System

### 1.1 Architecture Diagram
This diagram represents the structural architecture of the Recommendation System, highlighting the extraction logic, set membership routing, and the exploration-exploitation balance.

```mermaid
graph TD
    classDef database fill:#f9eeee,stroke:#333,stroke-width:2px;
    classDef process fill:#eef9f9,stroke:#333,stroke-width:2px;
    classDef decision fill:#ffffee,stroke:#333,stroke-width:2px;
    classDef output fill:#eeffee,stroke:#333,stroke-width:2px;

    subgraph Data_Layer [Data Persistence & Sources]
        DB[(MongoDB User History)]:::database
        Catalog[(Global Product Catalog)]:::database
    end

    subgraph Feature_Extraction [Latent Feature Extraction]
        HE[Historical Extraction Model]:::process
        CE[Category Encoding / Vectorization]:::process
    end

    subgraph Recommendation_Core [Recommendation Engine Core]
        CS{Cold-Start Threshold Condition}:::decision
        RS[Exploratory Random Sampling]:::process
        CB[Content-Based Set Filtering]:::process
        Sim[Set Membership Similarity / Jaccard]:::process
        Pad[Dynamic Popularity Padding]:::process
    end

    subgraph Presentation_Layer [Client Output]
        UI[Personalized Product Feed Interface]:::output
    end

    DB -->|Transaction Logs| HE
    HE -->|Category Taxonomies| CE
    CE --> CS
    
    CS -->|Null History Profile| RS
    CS -->|Populated Purchase History| CB
    
    CB -->|User Preference Sets| Sim
    Catalog -->|Candidate Subset| Sim
    
    Sim -->|Top K Candidates| Pad
    RS -->|Exploration Set| Pad
    Pad -->|Aggregated Output Matrix| UI
```

### 1.2 Logical Flowchart
This flowchart defines the step-by-step logic and the fail-safe operations when executing a recommendation request dynamically.

```mermaid
flowchart TD
    Start([Initialize Feed Request]) --> FetchData[Lookup User Purchase History]
    FetchData --> Check{History Count > 0?}
    
    Check -->|Yes| Extract[Extract Historical Category Sets]
    Check -->|No| ColdStart[Trigger Cold-Start Heuristic]
    
    Extract --> Filter[Filter Master Catalog by Matched Categories]
    Filter --> Sample[Randomly Sample 'N' Items from Subset]
    Sample --> CheckCount{Extracted Samples < N?}
    
    CheckCount -->|Yes| Pad[Pad Remainder with High-Velocity Popular Items]
    CheckCount -->|No| Finalize[Finalize Recommendation Array]
    
    Pad --> Finalize
    ColdStart --> FetchRandom[Fetch 'N' Catalog Items via Uniform Random Distribution]
    FetchRandom --> Finalize
    
    Finalize --> End([Return Finalized JSON Payload Array])
```

---

## 2. NLP Auto-Reply System (Flan-T5)

### 2.1 Architecture Diagram
This diagram represents the complete pipeline of the Auto-Reply sequence-to-sequence generation, from noisy real-world input to tokenized output, detailing the inner mechanisms of the Transformer.

```mermaid
graph TD
    classDef input fill:#fffaf0,stroke:#333,stroke-width:2px;
    classDef nlp fill:#f0f8ff,stroke:#333,stroke-width:2px;
    classDef model fill:#e6e6fa,stroke:#333,stroke-width:2px;
    classDef output fill:#f5fffa,stroke:#333,stroke-width:2px;

    subgraph Input_Space
        Rev[Raw Multi-Aspect Review String]:::input
    end

    subgraph Preprocessing_Pipeline [Robust Preprocessing Pipeline]
        LP[Case Normalization]:::nlp
        ET[Emoji-to-Text Transliteration]:::nlp
        PS[Regex Non-Alphanumeric Stripping]:::nlp
        SC[Latent Spell Correction Algorithm]:::nlp
        WS[Whitespace Normalizer]:::nlp
    end

    subgraph Semantic_Module [Semantic Mapping & Rule Extraction]
        SA[Hybrid Rule + Star-Rating Sentiment Calculator]:::nlp
        AE[Keyword-Based Aspect Extraction 'Shipping/Quality']:::nlp
        PC[Contextual Prompt Conditioning formulation]:::nlp
    end

    subgraph Transformer_Model [Flan-T5 Seq2Seq Transformer]
        subgraph Encoder_Block
            Emb[Token & Positional Embeddings]:::model
            MHA_E[Bidirectional Multi-Head Self-Attention]:::model
            FFN_E[Feed-Forward Network]:::model
        end
        subgraph Decoder_Block
            MHA_D[Masked Causal Self-Attention]:::model
            CA_D[Cross-Attention Mechanism]:::model
            FFN_D[Feed-Forward Network]:::model
        end
    end

    subgraph Inference_Decoding [Inference & Decoding Strategy]
        BS[Beam Search Generation 'num_beams=5']:::nlp
        TS[Temperature Scaling 'T=0.85']:::nlp
        NS[Nucleus Sampling 'p=0.92']:::nlp
        NG[N-gram Repetition Penalty]:::nlp
    end

    subgraph Output_Space
        Reply[Generated Empathetic Response String]:::output
    end

    Rev --> LP --> ET --> PS --> SC --> WS
    WS -->|Cleaned Text| SA
    WS -->|Cleaned Text| AE
    SA -->|Sentiment Vectors| PC
    AE -->|Complaint Vectors| PC
    
    PC -->|Conditioned Prompt String| Emb
    Emb --> MHA_E --> FFN_E
    FFN_E -->|Encoder Hidden States| CA_D
    
    MHA_D --> CA_D --> FFN_D
    FFN_D -->|Raw Logit Probs| BS
    BS --> TS --> NS --> NG
    NG --> Reply
```

### 2.2 Logical Flowchart
This flowchart captures the exact lifecycle and decision boundaries a customer review takes traversing the inference pipeline up to the API delivery.

```mermaid
flowchart TD
    Incoming([Receive Review Payload: Text + Rating]) --> Extract[Extract Text and Numerical Rating]
    Extract --> Clean[Execute 5-Step Text Normalization Pipeline]
    
    Clean --> ScoreText[Calculate Text-Based Sentiment Keywords]
    ScoreText --> Compare{Text Sentiment Aligns with Star Rating?}
    
    Compare -->|Match| Pure[Set Uniform Sentiment 'Positive/Negative']
    Compare -->|Mismatch| Mixed[Mark as Mixed Sentiment Classification]
    
    Pure --> Aspect[Extract Aspects: Shipping, Appearance, Quality, etc]
    Mixed --> Aspect
    
    Aspect --> Prompt[Build Dynamic Contextual Prompt based on Aspect & Sentiment]
    Prompt --> Tokens[Tokenizer Encoding 'max_length=128']
    
    Tokens --> Model[Flan-T5 Forward Pass Execution]
    
    Model --> Beams[Generate Multiple Beam Sequences]
    Beams --> Temp[Apply Temperature Scaling 0.85]
    Temp --> TopP[Apply Top-P Nucleus Sampling]
    TopP --> Dedup[Apply Repetition N-Gram Penalty]
    
    Dedup --> Decode[Decode Output Tokens to Final String]
    Decode --> Emit([Transmit Final Text Response to Client])
```
