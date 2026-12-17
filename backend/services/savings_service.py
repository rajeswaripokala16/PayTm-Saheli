from datetime import datetime, timezone
from sqlalchemy.orm import Session

from models.models import SavingsGoal, Transaction
from utils.localization import normalize_lang


def compute_savings_recommendation(db: Session, user_id: int, lang: str = "en") -> dict:
    """Calculate personalized monthly & weekly savings target from user's real cash flow."""
    lang = normalize_lang(lang)
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    txs = db.query(Transaction).filter(Transaction.user_id == user_id).all()
    cur_month = [
        t for t in txs
        if t.transaction_date.year == now.year and t.transaction_date.month == now.month
    ]
    base_txs = cur_month if cur_month else txs

    monthly_income = round(sum(t.amount for t in base_txs if t.type == "income"), 2)
    monthly_expenses = round(sum(t.amount for t in base_txs if t.type == "expense"), 2)
    net_surplus = round(monthly_income - monthly_expenses, 2)

    # Category spend breakdown to find discretionary reduction opportunity
    discretionary_cats = ("Food", "Marketing", "Other", "Transportation")
    discretionary_spend = round(
        sum(
            t.amount
            for t in base_txs
            if t.type == "expense" and t.category in discretionary_cats
        ),
        2,
    )

    if net_surplus > 2000:
        # Suggest ~40% of surplus rounded to nearest 500, capped reasonably
        raw_target = max(1000.0, min(net_surplus * 0.45, monthly_income * 0.25))
        suggested_monthly = round(raw_target / 500) * 500 or 1000.0
    elif net_surplus > 0:
        suggested_monthly = round(max(500.0, net_surplus * 0.5), -2)
    else:
        # Even if net surplus <= 0 (e.g. due to one-off large expense), suggest 10% trim on discretionary
        suggested_monthly = round(max(500.0, discretionary_spend * 0.15), -2)

    suggested_weekly = round(suggested_monthly / 4.0, 2)

    explanations = {
        "en": (
            f"Your recorded income is ₹{monthly_income:,.0f} and expenses are ₹{monthly_expenses:,.0f} "
            f"(net cash flow: ₹{net_surplus:,.0f}). Keeping room for unexpected shop costs, "
            f"setting aside ~₹{suggested_monthly:,.0f}/month (₹{suggested_weekly:,.0f}/week) is achievable "
            f"without squeezing essential inventory."
        ),
        "te": (
            f"మీ నమోదైన ఆదాయం ₹{monthly_income:,.0f} మరియు ఖర్చులు ₹{monthly_expenses:,.0f} "
            f"(నికర మిగులు: ₹{net_surplus:,.0f}). అత్యవసర దుకాణ ఖర్చులకు స్థలం ఉంచుతూ, "
            f"నెలకు ₹{suggested_monthly:,.0f} (వారానికి ₹{suggested_weekly:,.0f}) ఆదా చేయడం సాధ్యమవుతుంది."
        ),
        "hi": (
            f"आपकी दर्ज आय ₹{monthly_income:,.0f} और खर्च ₹{monthly_expenses:,.0f} है "
            f"(शुद्ध अधिशेष: ₹{net_surplus:,.0f})। दुकान के अचानक खर्चों को ध्यान में रखते हुए, "
            f"हर महीने ₹{suggested_monthly:,.0f} (₹{suggested_weekly:,.0f}/सप्ताह) बचाना व्यावहारिक लक्ष्य है।"
        ),
        "ta": (
            f"உங்கள் பதிவு செய்யப்பட்ட வருமானம் ₹{monthly_income:,.0f} மற்றும் செலவு ₹{monthly_expenses:,.0f} "
            f"(நிகர இருப்பு: ₹{net_surplus:,.0f}). அவசர கடை செலவுகளை சமாளிக்க, "
            f"மாதம் ₹{suggested_monthly:,.0f} (வாரம் ₹{suggested_weekly:,.0f}) சேமிப்பது சாத்தியமான இலக்காகும்."
        ),
    }

    goals = (
        db.query(SavingsGoal)
        .filter(SavingsGoal.user_id == user_id)
        .order_by(SavingsGoal.created_at.desc())
        .all()
    )
    total_saved = round(sum(g.current_amount for g in goals), 2)
    total_target = round(sum(g.target_amount for g in goals), 2)

    return {
        "monthly_income": monthly_income,
        "monthly_expenses": monthly_expenses,
        "net_surplus": net_surplus,
        "discretionary_spend": discretionary_spend,
        "suggested_monthly_target": suggested_monthly,
        "suggested_weekly_target": suggested_weekly,
        "explanation": explanations[lang],
        "total_saved_across_goals": total_saved,
        "total_goal_targets": total_target,
        "disclaimer": "Planning tool only: Paytm Saheli does not transfer money or hold deposits.",
    }
