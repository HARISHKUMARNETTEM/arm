"""
FastAPI Backend for NLP Auto-Reply Service

Endpoints:
    GET  /reply?text=<review>           → Generate reply for a review
    POST /generate-review-response      → Backward-compatible with Express server
    GET  /health                        → Health check with model status

Usage:
    python nlp_api.py
    # or: uvicorn nlp_api:app --host 0.0.0.0 --port 5002 --reload
"""

import time
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from nlp_service import ReviewResponseGenerator

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Arc NLP Auto-Reply API",
    description="AI-powered review auto-reply using fine-tuned Flan-T5",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Model loading (once at startup)
# ---------------------------------------------------------------------------
generator: Optional[ReviewResponseGenerator] = None


@app.on_event("startup")
async def load_model():
    global generator
    try:
        generator = ReviewResponseGenerator()
        print("✓ NLP Auto-Reply model loaded successfully")
    except Exception as e:
        print(f"✗ Failed to load NLP model: {e}")
        generator = None


# ---------------------------------------------------------------------------
# Request/Response models
# ---------------------------------------------------------------------------
class ReviewRequest(BaseModel):
    review_text: str
    rating: int = 3
    product_name: str = "your purchase"


class ReplyResponse(BaseModel):
    response: str
    sentiment: str
    confidence: float
    aspects: list
    inference_time_ms: float
    model: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/reply")
async def reply_get(text: str = Query(..., description="Review text to generate reply for")):
    """
    GET /reply?text=<review>
    Quick endpoint for generating a reply from a review.
    """
    if generator is None:
        raise HTTPException(status_code=503, detail="NLP model not loaded")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Review text cannot be empty")

    result = generator.generate_response(text)
    return result


@app.post("/reply")
async def reply_post(request: ReviewRequest):
    """
    POST /reply
    Generate reply with full review details.
    """
    if generator is None:
        raise HTTPException(status_code=503, detail="NLP model not loaded")

    result = generator.generate_response(
        request.review_text,
        request.rating,
        request.product_name,
    )
    return result


@app.post("/generate-review-response")
async def generate_review_response(request: ReviewRequest):
    """
    POST /generate-review-response
    Backward-compatible endpoint for existing Express server.
    """
    if generator is None:
        raise HTTPException(status_code=503, detail="NLP model not loaded")

    result = generator.generate_response(
        request.review_text,
        request.rating,
        request.product_name,
    )
    return result


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "online",
        "model_loaded": generator is not None,
        "model_type": "flan-t5-small-finetuned" if generator else None,
        "device": str(generator.device) if generator else None,
    }


# ---------------------------------------------------------------------------
# Run
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn

    print("\n" + "=" * 70)
    print("  ARC NLP AUTO-REPLY API — FastAPI")
    print("=" * 70)
    print("  Endpoints:")
    print("    GET  /reply?text=<review>")
    print("    POST /reply")
    print("    POST /generate-review-response")
    print("    GET  /health")
    print("=" * 70 + "\n")

    uvicorn.run(app, host="0.0.0.0", port=5002)
