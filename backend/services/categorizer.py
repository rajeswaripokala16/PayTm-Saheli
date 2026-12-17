from typing import Optional

VALID_CATEGORIES = [
    "Sales",
    "Inventory",
    "Transportation",
    "Electricity",
    "Rent",
    "Food",
    "Marketing",
    "Other",
]

KEYWORD_CATEGORY_MAP = {
    "Sales": [
        "sale", "sold", "stitching", "order", "customer", "qr", "soundbox",
        "pos", "alteration", "saree", "kurti", "catering", "tiffin", "payment received",
        "collection", "boutique", "blouse", "snack",
    ],
    "Inventory": [
        "stock", "wholesale", "fabric", "silk", "cotton", "thread", "lace",
        "beads", "rice", "pulses", "oil", "besan", "ghee", "flour", "material",
        "supplier", "mandi", "loom", "packaging", "box", "inventory", "restock",
    ],
    "Transportation": [
        "auto", "cab", "fuel", "petrol", "diesel", "delivery", "courier",
        "freight", "cargo", "bus", "transport", "rickshaw", "travel", "logistics",
    ],
    "Electricity": [
        "electricity", "power", "bill", "tsspdcl", "apcpdcl", "jvvnl",
        "tangedco", "eb bill", "bescom", "meter", "light",
    ],
    "Rent": [
        "rent", "lease", "shop rent", "space rent", "landlord", "complex", "plaza",
    ],
    "Food": [
        "tea", "chai", "coffee", "lunch", "dinner", "tiffin", "hotel", "snacks",
        "meal", "breakfast", "water",
    ],
    "Marketing": [
        "flyer", "banner", "sticker", "print", "ad", "ads", "whatsapp",
        "poster", "card", "pamphlet", "promotion", "marketing", "catalog",
    ],
}


def auto_categorize(
    tx_type: str,
    description: str,
    merchant: Optional[str] = None,
    requested_category: Optional[str] = None,
) -> str:
    """Determine transaction category using explicit choice or keyword rules."""
    if requested_category and requested_category in VALID_CATEGORIES:
        return requested_category

    text = f"{description or ''} {merchant or ''}".lower()

    for category, keywords in KEYWORD_CATEGORY_MAP.items():
        if category == "Sales" and tx_type != "income":
            continue
        if any(kw in text for kw in keywords):
            return category

    if tx_type == "income":
        return "Sales"
    return "Other"
