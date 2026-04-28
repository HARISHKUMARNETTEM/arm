"""
Preprocessing Pipeline for NLP Auto-Reply System
Handles: lowercasing, emoji conversion, special character removal,
         spell correction, and whitespace normalization.
"""

import re
import emoji


def convert_emojis(text: str) -> str:
    """Convert emojis to their text description."""
    return emoji.demojize(text, delimiters=(" ", " "))


def remove_special_characters(text: str) -> str:
    """
    Remove special characters but preserve sentence structure.
    Keeps: letters, digits, basic punctuation (. , ! ? ' - :), spaces
    """
    # Remove HTML entities
    text = re.sub(r"&[a-zA-Z]+;", " ", text)
    # Remove URLs
    text = re.sub(r"https?://\S+", "", text)
    # Keep only alphanumeric, spaces, and basic punctuation
    text = re.sub(r"[^a-zA-Z0-9\s.,!?'\-:]", " ", text)
    return text


def normalize_whitespace(text: str) -> str:
    """Collapse multiple spaces/newlines into single spaces."""
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def spell_correct(text: str) -> str:
    """
    Lightweight spell correction using TextBlob.
    Only applied if textblob is available; gracefully degrades.
    """
    try:
        from textblob import TextBlob
        blob = TextBlob(text)
        corrected = str(blob.correct())
        return corrected
    except Exception:
        return text


def preprocess(text: str, correct_spelling: bool = True) -> str:
    """
    Full preprocessing pipeline.
    
    Steps:
        1. Lowercase
        2. Convert emojis to text
        3. Remove special characters
        4. Spell correction (optional, slower)
        5. Normalize whitespace
    
    Args:
        text: Raw review text
        correct_spelling: Whether to apply spell correction (slower)
    
    Returns:
        Cleaned text ready for model input
    """
    if not text or not text.strip():
        return ""

    # 1. Lowercase
    text = text.lower()

    # 2. Emojis → text
    text = convert_emojis(text)

    # 3. Remove special characters
    text = remove_special_characters(text)

    # 4. Spell correction (optional — skip during training for speed)
    if correct_spelling:
        text = spell_correct(text)

    # 5. Whitespace normalization
    text = normalize_whitespace(text)

    return text


# ---------------------------------------------------------------------------
# Demo
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    test_cases = [
        "I ABSOLUTELY LOVE this product!!! 😍❤️🔥",
        "The produt is realy bad, dont buy it 😡",
        "It's okay... nothing     special   but works fine 👌",
        "TERRIBLE!!! customer service was &amp; rude    https://example.com",
        "greate item, wroks perfeclty 💯✨",
    ]

    print("=" * 60)
    print("PREPROCESSING PIPELINE DEMO")
    print("=" * 60)

    for text in test_cases:
        cleaned = preprocess(text, correct_spelling=True)
        print(f"\n  Input:  {text}")
        print(f"  Output: {cleaned}")

    print("\n" + "=" * 60)
    print("✅ Preprocessing demo complete!")
