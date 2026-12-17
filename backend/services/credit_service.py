from collections import defaultdict
from sqlalchemy.orm import Session

from models.models import FraudAlert, Transaction
from utils.localization import CREDIT_DISCLAIMER, normalize_lang


def compute_credit_readiness(db: Session, user_id: int, lang: str = "en") -> dict:
    """Compute transparent, educational credit-readiness indicators from demo records."""
    lang = normalize_lang(lang)
    txs = db.query(Transaction).filter(Transaction.user_id == user_id).all()
    alerts = (
        db.query(FraudAlert)
        .filter(FraudAlert.user_id == user_id, FraudAlert.status.in_(["Open", "Reported"]))
        .all()
    )

    monthly_buckets: dict[str, dict[str, float]] = defaultdict(
        lambda: {"income": 0.0, "expense": 0.0}
    )
    digital_count = 0
    for t in txs:
        key = t.transaction_date.strftime("%Y-%m")
        if t.type == "income":
            monthly_buckets[key]["income"] += t.amount
        else:
            monthly_buckets[key]["expense"] += t.amount
        if t.payment_method in ("UPI", "Bank Transfer"):
            digital_count += 1

    months_tracked = len(monthly_buckets)
    positive_months = sum(
        1 for v in monthly_buckets.values() if v["income"] > v["expense"]
    )
    total_income = round(sum(t.amount for t in txs if t.type == "income"), 2)
    total_expense = round(sum(t.amount for t in txs if t.type == "expense"), 2)
    avg_monthly_income = round(total_income / max(months_tracked, 1), 2)
    avg_monthly_expense = round(total_expense / max(months_tracked, 1), 2)
    net_cash_flow = round(avg_monthly_income - avg_monthly_expense, 2)

    expense_ratio = (total_expense / total_income) if total_income > 0 else 1.0
    digital_ratio = (digital_count / len(txs)) if txs else 0.0

    # Transparent weighted educational readiness index (0-100, NOT a credit score)
    income_pts = 25 if avg_monthly_income >= 25000 else (15 if avg_monthly_income >= 10000 else 5)
    consistency_pts = min(25, round((positive_months / max(months_tracked, 1)) * 25))
    expense_pts = 25 if expense_ratio <= 0.7 else (15 if expense_ratio <= 0.9 else 5)
    digital_pts = min(15, round(digital_ratio * 15))
    safety_pts = 10 if len(alerts) == 0 else (5 if len(alerts) <= 2 else 2)

    readiness_index = min(100, income_pts + consistency_pts + expense_pts + digital_pts + safety_pts)
    if readiness_index >= 75:
        tier = "Strong Foundation"
    elif readiness_index >= 50:
        tier = "Developing"
    else:
        tier = "Early Stage"

    factors = [
        {
            "factor": "Monthly Cash-Flow Surplus",
            "status": "Positive" if net_cash_flow > 0 else "Needs Attention",
            "points": consistency_pts,
            "max_points": 25,
            "detail": f"{positive_months} of {max(months_tracked, 1)} recorded months showed net positive surplus (Avg net: ₹{net_cash_flow:,.0f}/mo).",
        },
        {
            "factor": "Expense-to-Income Discipline",
            "status": "Healthy" if expense_ratio <= 0.75 else "Moderate",
            "points": expense_pts,
            "max_points": 25,
            "detail": f"Recorded expenses are {round(expense_ratio * 100, 1)}% of recorded income.",
        },
        {
            "factor": "Business Income Volume",
            "status": "Consistent" if avg_monthly_income >= 25000 else "Growing",
            "points": income_pts,
            "max_points": 25,
            "detail": f"Average recorded monthly business inflow is ₹{avg_monthly_income:,.0f}.",
        },
        {
            "factor": "Digital Transaction Trail (UPI/Bank)",
            "status": "Strong" if digital_ratio >= 0.7 else "Fair",
            "points": digital_pts,
            "max_points": 15,
            "detail": f"{round(digital_ratio * 100, 1)}% of recorded transactions have verifiable digital payment trails.",
        },
        {
            "factor": "Account Safety Hygiene",
            "status": "Clean" if len(alerts) == 0 else f"{len(alerts)} Open Alert(s)",
            "points": safety_pts,
            "max_points": 10,
            "detail": "Resolving or reviewing flagged alerts improves transaction record clarity.",
        },
    ]

    checklist = [
        {"item": "Aadhaar & PAN Card (KYC identity proof)", "category": "Identity", "essential": True},
        {"item": "Udyam Registration Certificate (free MSME registration)", "category": "Business Proof", "essential": True},
        {"item": "6 months bank / UPI settlement statements", "category": "Cash Flow", "essential": True},
        {"item": "Shop license / Panchayat or Municipal trade receipt", "category": "Address & Premise", "essential": False},
        {"item": "Daily sales & supplier purchase register", "category": "Bookkeeping", "essential": True},
    ]

    guidance = {
        "en": [
            "Keep personal and business UPI payments separate so lenders can clearly verify business cash flow.",
            "Maintain at least 3–6 months of consistent digital sales records before applying to an RBI-regulated bank or NBFC.",
            "Register for free Udyam MSME ID to access priority-sector micro-enterprise schemes such as MUDRA.",
        ],
        "te": [
            "వ్యాపార నగదు ప్రవాహాన్ని స్పష్టంగా చూపించడానికి వ్యక్తిగత మరియు వ్యాపార UPI చెల్లింపులను వేరుగా ఉంచండి.",
            "RBI నియంత్రిత బ్యాంక్ లేదా NBFCకి దరఖాస్తు చేసే ముందు కనీసం 3–6 నెలల డిజిటల్ అమ్మకాల రికార్డులను నిర్వహించండి.",
            "MUDRA వంటి సూక్ష్మ-వ్యాపార పథకాల కోసం ఉచిత ఉదయం (Udyam) MSME నమోదు చేసుకోండి.",
        ],
        "hi": [
            "व्यक्तिगत और व्यावसायिक UPI भुगतानों को अलग रखें ताकि ऋणदाता व्यवसाय के नकदी प्रवाह को स्पष्ट देख सकें।",
            "RBI-विनियमित बैंक या NBFC में आवेदन करने से पहले कम से कम 3–6 महीने के डिजिटल बिक्री रिकॉर्ड रखें।",
            "MUDRA जैसी सूक्ष्म-उद्यम योजनाओं की जानकारी के लिए निःशुल्क उद्यम (Udyam) MSME पंजीकरण कराएं।",
        ],
        "ta": [
            "வணிக பணப் புழக்கத்தைத் தெளிவாகக் காட்ட தனிப்பட்ட மற்றும் வணிக UPI பரிவர்த்தனைகளைத் தனித்தனியாக வைத்திருங்கள்.",
            "RBI அங்கீகரிக்கப்பட்ட வங்கி அல்லது NBFC-யில் விண்ணப்பிக்கும் முன் 3–6 மாத டிஜிட்டல் விற்பனைப் பதிவுகளைப் பராமரிக்கவும்.",
            "MUDRA போன்ற சிறு தொழில் திட்டங்களுக்கு இலவச உதயம் (Udyam) MSME பதிவு செய்யுங்கள்.",
        ],
    }

    return {
        "readiness_indicator": readiness_index,
        "readiness_tier": tier,
        "is_official_credit_score": False,
        "months_tracked": months_tracked,
        "avg_monthly_income": avg_monthly_income,
        "avg_monthly_expense": avg_monthly_expense,
        "net_monthly_cashflow": net_cash_flow,
        "expense_to_income_ratio": round(expense_ratio, 3),
        "factors": factors,
        "document_checklist": checklist,
        "educational_guidance": guidance[lang],
        "disclaimer": CREDIT_DISCLAIMER[lang],
    }
