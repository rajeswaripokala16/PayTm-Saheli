from datetime import timedelta
import statistics
from typing import Optional
from sqlalchemy.orm import Session

from models.models import FraudAlert, Notification, Transaction
from utils.localization import FRAUD_DISCLAIMERS, normalize_lang


SUSPICIOUS_KEYWORDS = (
    "unknown",
    "urgent",
    "lottery",
    "prize",
    "kyc",
    "refund link",
    "unrecognized",
    "verify pin",
)


def _localized_action(risk_level: str, lang: str) -> str:
    actions = {
        "High": {
            "en": "Do not repeat this transfer or share any UPI PIN/OTP. Verify the recipient directly and report via Grievance Center if unrecognized.",
            "te": "ఈ బదిలీని మళ్ళీ చేయవద్దు మరియు UPI PIN/OTP పంచవద్దు. గ్రహీతను ధృవీకరించండి, తెలియనిదైతే ఫిర్యాదు కేంద్రంలో నివేదించండి.",
            "hi": "इस ट्रांसफर को दोहराएं नहीं और UPI PIN/OTP साझा न करें। प्राप्तकर्ता की पुष्टि करें, अनजान होने पर शिकायत केंद्र में रिपोर्ट करें।",
            "ta": "இந்தப் பரிமாற்றத்தை மீண்டும் செய்யாதீர்கள் மற்றும் UPI PIN/OTP பகிராதீர்கள். தெரியாததாக இருந்தால் புகார் மையத்தில் தெரிவிக்கவும்.",
        },
        "Medium": {
            "en": "Double-check if this duplicate or rapid charge was intentional. Keep your receipt or transaction reference handy.",
            "te": "ఈ డూప్లికేట్ లేదా వేగవంతమైన చెల్లింపు మీరు చేసిందేనా అని తనిఖీ చేయండి. రసీదు లేదా రిఫరెన్స్ నంబర్ భద్రపరచండి.",
            "hi": "जांचें कि क्या यह दोहरा या तेज भुगतान आपकी जानकारी में था। रसीद या ट्रांजेक्शन रेफरेंस सुरक्षित रखें।",
            "ta": "இந்த இரட்டை அல்லது விரைவான கட்டணம் நீங்கள் செய்ததா என சரிபார்க்கவும். பரிவர்த்தனை எண்ணை பாதுகாக்கவும்.",
        },
        "Low": {
            "en": "Pattern is slightly above routine average. Continue monitoring your weekly statements.",
            "te": "ఈ మొత్తం సాధారణ సగటు కంటే కొద్దిగా ఎక్కువగా ఉంది. వారాంతపు ఖాతా వివరాలను గమనిస్తూ ఉండండి.",
            "hi": "यह राशि सामान्य औसत से थोड़ी अधिक है। अपने साप्ताहिक विवरण पर नजर रखें।",
            "ta": "இந்தத் தொகை வழக்கமான சராசரியை விட சற்று அதிகம். வாராந்திர அறிக்கையை கவனிக்கவும்.",
        },
    }
    return actions.get(risk_level, actions["Medium"]).get(lang, actions["Medium"]["en"])


def evaluate_single_transaction(
    db: Session,
    tx: Transaction,
    lang: str = "en",
) -> Optional[FraudAlert]:
    """Evaluate a newly created transaction against user's historical spending pattern."""
    if tx.type != "expense":
        return None

    lang = normalize_lang(lang)
    history = (
        db.query(Transaction)
        .filter(
            Transaction.user_id == tx.user_id,
            Transaction.type == "expense",
            Transaction.id != tx.id,
        )
        .all()
    )

    amounts = [h.amount for h in history if h.amount > 0]
    baseline_avg = statistics.mean(amounts) if amounts else 2500.0
    baseline_std = statistics.pstdev(amounts) if len(amounts) > 1 else 1200.0

    risk_level = None
    reasons: list[str] = []

    # 1. Statistical / high-amount spike check
    high_threshold = max(15000.0, baseline_avg + 2.5 * max(baseline_std, 1000.0))
    medium_threshold = max(8000.0, baseline_avg * 2.2)

    if tx.amount >= high_threshold:
        risk_level = "High"
        reasons.append(
            f"Amount ₹{tx.amount:,.0f} is significantly higher than your usual expense average (₹{baseline_avg:,.0f})."
        )
    elif tx.amount >= medium_threshold:
        risk_level = "Medium"
        reasons.append(
            f"Amount ₹{tx.amount:,.0f} is more than double your typical transaction average (₹{baseline_avg:,.0f})."
        )

    # 2. Repeated quick-succession transaction check (within 15 minutes)
    window_start = tx.transaction_date - timedelta(minutes=15)
    window_end = tx.transaction_date + timedelta(minutes=15)
    recent_matches = [
        h
        for h in history
        if window_start <= h.transaction_date <= window_end
        and (
            abs(h.amount - tx.amount) < 1.0
            or (
                tx.merchant_or_party
                and h.merchant_or_party
                and tx.merchant_or_party.lower() == h.merchant_or_party.lower()
            )
        )
    ]
    if recent_matches:
        risk_level = "High" if risk_level == "High" else "Medium"
        reasons.append(
            f"Repeated transaction pattern detected within 15 minutes ({len(recent_matches) + 1} similar entries)."
        )

    # 3. Suspicious description / merchant keyword check
    combined_text = f"{tx.description} {tx.merchant_or_party or ''}".lower()
    matched_kw = [kw for kw in SUSPICIOUS_KEYWORDS if kw in combined_text]
    if matched_kw:
        risk_level = "High" if tx.amount >= 10000 else (risk_level or "Medium")
        reasons.append(
            f"Contains high-caution pattern/keyword ('{matched_kw[0]}')."
        )

    if not risk_level:
        return None

    tx.is_flagged = True
    tx.risk_level = risk_level

    reason_text = " ".join(reasons)
    action_text = _localized_action(risk_level, lang)

    alert = FraudAlert(
        user_id=tx.user_id,
        transaction_id=tx.id,
        risk_level=risk_level,
        reason=reason_text,
        recommended_action=action_text,
        status="Open",
        user_reported=False,
    )
    db.add(alert)
    db.add(
        Notification(
            user_id=tx.user_id,
            title=f"{risk_level} Risk Transaction Flagged",
            message=f"₹{tx.amount:,.0f} ({tx.description}): {reason_text}",
            type="alert",
            is_read=False,
            action_url="/fraud-alerts",
        )
    )
    db.commit()
    db.refresh(alert)
    return alert


def analyze_user_transactions(db: Session, user_id: int, lang: str = "en") -> dict:
    """Run anomaly detection across all user expense transactions."""
    lang = normalize_lang(lang)
    expenses = (
        db.query(Transaction)
        .filter(Transaction.user_id == user_id, Transaction.type == "expense")
        .order_by(Transaction.transaction_date.desc())
        .all()
    )

    existing_alert_tx_ids = {
        a.transaction_id
        for a in db.query(FraudAlert).filter(FraudAlert.user_id == user_id).all()
        if a.transaction_id is not None
    }

    amounts = [e.amount for e in expenses if e.amount > 0]
    baseline_avg = statistics.mean(amounts) if amounts else 0.0
    baseline_std = statistics.pstdev(amounts) if len(amounts) > 1 else 0.0

    new_alerts_created = 0
    for tx in expenses:
        if tx.id in existing_alert_tx_ids:
            continue
        created = evaluate_single_transaction(db, tx, lang=lang)
        if created:
            new_alerts_created += 1

    alerts = (
        db.query(FraudAlert)
        .filter(FraudAlert.user_id == user_id)
        .order_by(FraudAlert.created_at.desc())
        .all()
    )

    return {
        "analyzed_transactions": len(expenses),
        "new_alerts_created": new_alerts_created,
        "total_alerts": len(alerts),
        "baseline_avg_expense": round(baseline_avg, 2),
        "baseline_std_expense": round(baseline_std, 2),
        "disclaimer": FRAUD_DISCLAIMERS[lang],
    }


def list_fraud_alerts(db: Session, user_id: int) -> list[dict]:
    """Return user's fraud alerts enriched with transaction details."""
    alerts = (
        db.query(FraudAlert)
        .filter(FraudAlert.user_id == user_id)
        .order_by(FraudAlert.created_at.desc())
        .all()
    )
    results = []
    for a in alerts:
        tx = a.transaction
        results.append(
            {
                "id": a.id,
                "user_id": a.user_id,
                "transaction_id": a.transaction_id,
                "risk_level": a.risk_level,
                "reason": a.reason,
                "recommended_action": a.recommended_action,
                "status": a.status,
                "user_reported": a.user_reported,
                "created_at": a.created_at,
                "transaction_ref": tx.transaction_ref if tx else None,
                "transaction_amount": tx.amount if tx else None,
                "transaction_description": tx.description if tx else None,
            }
        )
    return results


def report_suspicious_activity(
    db: Session,
    user_id: int,
    transaction_id: Optional[int] = None,
    alert_id: Optional[int] = None,
    reason: Optional[str] = None,
    lang: str = "en",
) -> FraudAlert:
    """Allow user to flag/report a suspicious transaction or escalate an existing alert."""
    lang = normalize_lang(lang)
    alert: Optional[FraudAlert] = None

    if alert_id:
        alert = (
            db.query(FraudAlert)
            .filter(FraudAlert.id == alert_id, FraudAlert.user_id == user_id)
            .first()
        )
    elif transaction_id:
        alert = (
            db.query(FraudAlert)
            .filter(
                FraudAlert.transaction_id == transaction_id,
                FraudAlert.user_id == user_id,
            )
            .first()
        )

    if alert:
        alert.status = "Reported"
        alert.user_reported = True
        if reason:
            alert.reason = f"{alert.reason} | User note: {reason}"
        if alert.transaction:
            alert.transaction.is_flagged = True
            if alert.transaction.risk_level == "Low":
                alert.transaction.risk_level = "Medium"
    else:
        tx = None
        if transaction_id:
            tx = (
                db.query(Transaction)
                .filter(Transaction.id == transaction_id, Transaction.user_id == user_id)
                .first()
            )
            if not tx:
                raise ValueError("Transaction not found for this user.")
            tx.is_flagged = True
            tx.risk_level = "High" if tx.amount >= 10000 else "Medium"

        alert = FraudAlert(
            user_id=user_id,
            transaction_id=tx.id if tx else None,
            risk_level=tx.risk_level if tx else "Medium",
            reason=reason or "User manually reported suspicious transaction activity.",
            recommended_action=_localized_action("High", lang),
            status="Reported",
            user_reported=True,
        )
        db.add(alert)

    db.add(
        Notification(
            user_id=user_id,
            title="Suspicious Activity Reported",
            message="Your alert report has been logged in Security Center. You can also submit a detailed grievance ticket.",
            type="warning",
            is_read=False,
            action_url="/grievance",
        )
    )
    db.commit()
    db.refresh(alert)
    return alert
