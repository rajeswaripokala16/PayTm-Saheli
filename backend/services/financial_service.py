from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session

from models.models import FinancialSummary, FraudAlert, Notification, Transaction


def _now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def get_dashboard_summary(
    db: Session,
    user_id: int,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    category: Optional[str] = None,
    tx_type: Optional[str] = None,
) -> dict:
    """Compute real-time financial summary from the user's database records."""
    now = _now_utc()
    all_txs = (
        db.query(Transaction)
        .filter(Transaction.user_id == user_id)
        .order_by(Transaction.transaction_date.desc())
        .all()
    )

    filtered = all_txs
    if start_date:
        filtered = [t for t in filtered if t.transaction_date >= start_date]
    if end_date:
        filtered = [t for t in filtered if t.transaction_date <= end_date]
    if category and category != "All":
        filtered = [t for t in filtered if t.category == category]
    if tx_type and tx_type != "all":
        filtered = [t for t in filtered if t.type == tx_type]

    # Overall filtered totals
    total_income = round(sum(t.amount for t in filtered if t.type == "income"), 2)
    total_expense = round(sum(t.amount for t in filtered if t.type == "expense"), 2)
    available_balance = round(
        sum(t.amount for t in all_txs if t.type == "income")
        - sum(t.amount for t in all_txs if t.type == "expense"),
        2,
    )

    # Current month metrics
    cur_month_txs = [
        t
        for t in all_txs
        if t.transaction_date.year == now.year and t.transaction_date.month == now.month
    ]
    month_income = round(sum(t.amount for t in cur_month_txs if t.type == "income"), 2)
    month_expense = round(sum(t.amount for t in cur_month_txs if t.type == "expense"), 2)
    monthly_savings = round(month_income - month_expense, 2)

    open_alerts = (
        db.query(FraudAlert)
        .filter(FraudAlert.user_id == user_id, FraudAlert.status.in_(["Open", "Reported"]))
        .order_by(FraudAlert.created_at.desc())
        .all()
    )

    pending_bills = [
        t for t in all_txs if t.bill_status == "Pending" or (t.is_recurring_bill and t.bill_status != "Paid")
    ]

    unread_notifications = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read.is_(False))
        .count()
    )

    return {
        "total_income": total_income,
        "total_expenses": total_expense,
        "available_balance": available_balance,
        "monthly_income": month_income,
        "monthly_expenses": month_expense,
        "monthly_savings": monthly_savings,
        "transaction_count": len(filtered),
        "open_alerts_count": len(open_alerts),
        "unread_notifications_count": unread_notifications,
        "recent_transactions": [
            {
                "id": t.id,
                "type": t.type,
                "amount": t.amount,
                "category": t.category,
                "description": t.description,
                "merchant_or_party": t.merchant_or_party,
                "transaction_ref": t.transaction_ref,
                "payment_method": t.payment_method,
                "transaction_date": t.transaction_date.isoformat(),
                "is_flagged": t.is_flagged,
                "risk_level": t.risk_level,
                "bill_status": t.bill_status,
            }
            for t in filtered[:8]
        ],
        "security_alerts": [
            {
                "id": a.id,
                "transaction_id": a.transaction_id,
                "risk_level": a.risk_level,
                "reason": a.reason,
                "recommended_action": a.recommended_action,
                "status": a.status,
                "created_at": a.created_at.isoformat(),
            }
            for a in open_alerts[:4]
        ],
        "pending_bills": [
            {
                "id": b.id,
                "description": b.description,
                "category": b.category,
                "amount": b.amount,
                "merchant_or_party": b.merchant_or_party,
                "transaction_date": b.transaction_date.isoformat(),
                "bill_status": b.bill_status,
            }
            for b in pending_bills[:5]
        ],
    }


def get_dashboard_charts(
    db: Session,
    user_id: int,
    period: str = "monthly",
) -> dict:
    """Return Income vs Expense series, Category breakdown, and Daily/Weekly/Monthly summaries."""
    now = _now_utc()
    txs = (
        db.query(Transaction)
        .filter(Transaction.user_id == user_id)
        .order_by(Transaction.transaction_date.asc())
        .all()
    )

    # Monthly overview (last 6 months including current)
    monthly_map: dict[str, dict[str, float]] = defaultdict(
        lambda: {"income": 0.0, "expense": 0.0}
    )
    for t in txs:
        key = t.transaction_date.strftime("%Y-%m")
        if t.type == "income":
            monthly_map[key]["income"] += t.amount
        else:
            monthly_map[key]["expense"] += t.amount

    monthly_series = []
    for key in sorted(monthly_map.keys())[-6:]:
        dt = datetime.strptime(key, "%Y-%m")
        inc = round(monthly_map[key]["income"], 2)
        exp = round(monthly_map[key]["expense"], 2)
        monthly_series.append(
            {
                "period": key,
                "label": dt.strftime("%b %Y"),
                "income": inc,
                "expense": exp,
                "net": round(inc - exp, 2),
            }
        )

    # Weekly overview (last 4 weeks)
    weekly_series = []
    for w in range(3, -1, -1):
        w_end = now - timedelta(days=7 * w)
        w_start = w_end - timedelta(days=7)
        w_txs = [t for t in txs if w_start < t.transaction_date <= w_end]
        inc = round(sum(t.amount for t in w_txs if t.type == "income"), 2)
        exp = round(sum(t.amount for t in w_txs if t.type == "expense"), 2)
        weekly_series.append(
            {
                "label": f"Week {4 - w}",
                "income": inc,
                "expense": exp,
                "net": round(inc - exp, 2),
            }
        )

    # Daily overview (last 7 days)
    daily_series = []
    for d in range(6, -1, -1):
        day = (now - timedelta(days=d)).date()
        d_txs = [t for t in txs if t.transaction_date.date() == day]
        inc = round(sum(t.amount for t in d_txs if t.type == "income"), 2)
        exp = round(sum(t.amount for t in d_txs if t.type == "expense"), 2)
        daily_series.append(
            {
                "label": day.strftime("%d %b"),
                "income": inc,
                "expense": exp,
                "net": round(inc - exp, 2),
            }
        )

    # Spending category breakdown (current month if available, else all expenses)
    cur_expenses = [
        t
        for t in txs
        if t.type == "expense"
        and t.transaction_date.year == now.year
        and t.transaction_date.month == now.month
    ]
    if not cur_expenses:
        cur_expenses = [t for t in txs if t.type == "expense"]

    cat_totals: dict[str, float] = defaultdict(float)
    for t in cur_expenses:
        cat_totals[t.category] += t.amount

    total_exp_sum = sum(cat_totals.values()) or 1.0
    category_breakdown = [
        {
            "category": cat,
            "amount": round(amt, 2),
            "percentage": round((amt / total_exp_sum) * 100, 1),
        }
        for cat, amt in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    # Period summary snapshots (Daily / Weekly / Monthly)
    today_txs = [t for t in txs if t.transaction_date.date() == now.date()]
    week_txs = [t for t in txs if t.transaction_date >= (now - timedelta(days=7))]
    month_txs = [
        t
        for t in txs
        if t.transaction_date.year == now.year and t.transaction_date.month == now.month
    ]

    def _summarize(bucket: list[Transaction]) -> dict:
        inc = round(sum(t.amount for t in bucket if t.type == "income"), 2)
        exp = round(sum(t.amount for t in bucket if t.type == "expense"), 2)
        return {
            "income": inc,
            "expense": exp,
            "net": round(inc - exp, 2),
            "count": len(bucket),
        }

    # Persist latest monthly summary snapshot
    month_sum = _summarize(month_txs)
    top_cat = category_breakdown[0]["category"] if category_breakdown else None
    period_label = now.strftime("%Y-%m")
    existing_snap = (
        db.query(FinancialSummary)
        .filter(
            FinancialSummary.user_id == user_id,
            FinancialSummary.period_type == "monthly",
            FinancialSummary.period_label == period_label,
        )
        .first()
    )
    if existing_snap:
        existing_snap.total_income = month_sum["income"]
        existing_snap.total_expense = month_sum["expense"]
        existing_snap.net_savings = month_sum["net"]
        existing_snap.top_category = top_cat
        existing_snap.generated_at = now
    else:
        db.add(
            FinancialSummary(
                user_id=user_id,
                period_type="monthly",
                period_label=period_label,
                total_income=month_sum["income"],
                total_expense=month_sum["expense"],
                net_savings=month_sum["net"],
                top_category=top_cat,
            )
        )
    db.commit()

    return {
        "active_period": period,
        "monthly_overview": monthly_series,
        "weekly_overview": weekly_series,
        "daily_overview": daily_series,
        "category_breakdown": category_breakdown,
        "summaries": {
            "daily": _summarize(today_txs),
            "weekly": _summarize(week_txs),
            "monthly": month_sum,
        },
    }
