import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from api.deps import get_current_user
from database.session import get_db
from models.models import (
    Complaint,
    InsuranceProduct,
    Notification,
    SavingsGoal,
    User,
)
from schemas.schemas import (
    ComplaintCreate,
    ComplaintOut,
    ComplaintStatusUpdate,
    FraudAlertOut,
    FraudReportRequest,
    NotificationOut,
    SavingsGoalCreate,
    SavingsGoalOut,
    SavingsGoalUpdate,
)
from services.credit_service import compute_credit_readiness
from services.fraud_service import (
    analyze_user_transactions,
    list_fraud_alerts,
    report_suspicious_activity,
)
from services.savings_service import compute_savings_recommendation
from utils.localization import FRAUD_DISCLAIMERS, normalize_lang

fraud_router = APIRouter(prefix="/api/fraud", tags=["Fraud & Security"])
savings_router = APIRouter(prefix="/api/savings", tags=["Savings Planner"])
complaints_router = APIRouter(prefix="/api/complaints", tags=["Grievance Center"])
credit_router = APIRouter(prefix="/api/credit", tags=["Credit Readiness"])
insurance_router = APIRouter(prefix="/api/insurance", tags=["Insurance Discovery"])
notifications_router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


# ---------- Fraud & Security ----------
@fraud_router.get("/alerts", response_model=list[FraudAlertOut])
def get_fraud_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return list_fraud_alerts(db, current_user.id)


@fraud_router.post("/analyze")
def run_fraud_analysis(
    language: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lang = normalize_lang(language or current_user.preferred_language)
    return analyze_user_transactions(db, current_user.id, lang=lang)


@fraud_router.post("/report", response_model=FraudAlertOut)
def report_fraud(
    payload: FraudReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        alert = report_suspicious_activity(
            db,
            current_user.id,
            transaction_id=payload.transaction_id,
            alert_id=payload.alert_id,
            reason=payload.reason,
            lang=payload.language or current_user.preferred_language,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    tx = alert.transaction
    return {
        "id": alert.id,
        "user_id": alert.user_id,
        "transaction_id": alert.transaction_id,
        "risk_level": alert.risk_level,
        "reason": alert.reason,
        "recommended_action": alert.recommended_action,
        "status": alert.status,
        "user_reported": alert.user_reported,
        "created_at": alert.created_at,
        "transaction_ref": tx.transaction_ref if tx else None,
        "transaction_amount": tx.amount if tx else None,
        "transaction_description": tx.description if tx else None,
    }


@fraud_router.get("/disclaimer")
def fraud_disclaimer(
    language: str | None = Query(None),
    current_user: User = Depends(get_current_user),
):
    lang = normalize_lang(language or current_user.preferred_language)
    return {"disclaimer": FRAUD_DISCLAIMERS[lang]}


# ---------- Savings ----------
@savings_router.get("/recommendation")
def savings_recommendation(
    language: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lang = normalize_lang(language or current_user.preferred_language)
    return compute_savings_recommendation(db, current_user.id, lang=lang)


@savings_router.get("/goals", response_model=list[SavingsGoalOut])
def list_savings_goals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(SavingsGoal)
        .filter(SavingsGoal.user_id == current_user.id)
        .order_by(SavingsGoal.created_at.desc())
        .all()
    )


@savings_router.post("/goals", response_model=SavingsGoalOut, status_code=status.HTTP_201_CREATED)
def create_savings_goal(
    payload: SavingsGoalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal_status = "Completed" if payload.current_amount >= payload.target_amount else "Active"
    goal = SavingsGoal(
        user_id=current_user.id,
        title=payload.title.strip(),
        target_amount=round(payload.target_amount, 2),
        current_amount=round(payload.current_amount, 2),
        frequency=payload.frequency,
        target_date=payload.target_date,
        status=goal_status,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@savings_router.put("/goals/{goal_id}", response_model=SavingsGoalOut)
def update_savings_goal(
    goal_id: int,
    payload: SavingsGoalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = (
        db.query(SavingsGoal)
        .filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found.")

    if payload.title is not None:
        goal.title = payload.title.strip()
    if payload.target_amount is not None:
        goal.target_amount = round(payload.target_amount, 2)
    if payload.current_amount is not None:
        goal.current_amount = round(payload.current_amount, 2)
    if payload.add_amount is not None:
        goal.current_amount = round(goal.current_amount + payload.add_amount, 2)
    if payload.frequency is not None:
        goal.frequency = payload.frequency
    if payload.target_date is not None:
        goal.target_date = payload.target_date
    if payload.notes is not None:
        goal.notes = payload.notes.strip()
    if payload.status is not None:
        goal.status = payload.status
    elif goal.current_amount >= goal.target_amount:
        goal.status = "Completed"

    db.commit()
    db.refresh(goal)
    return goal


@savings_router.delete("/goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_savings_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = (
        db.query(SavingsGoal)
        .filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found.")
    db.delete(goal)
    db.commit()
    return None


# ---------- Complaints / Grievance ----------
@complaints_router.get("", response_model=list[ComplaintOut])
def list_complaints(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Complaint)
        .filter(Complaint.user_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )


@complaints_router.post("", response_model=ComplaintOut, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: ComplaintCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket_no = f"SHL-{current_user.id}-{uuid.uuid4().hex[:6].upper()}"
    complaint = Complaint(
        user_id=current_user.id,
        ticket_number=ticket_no,
        category=payload.category.strip(),
        transaction_ref=payload.transaction_ref.strip() if payload.transaction_ref else None,
        description=payload.description.strip(),
        attachment_name=payload.attachment_name.strip() if payload.attachment_name else None,
        status="Submitted",
        resolution_notes="Simulated ticket logged in Paytm Saheli demo support center (not connected to live Paytm support).",
    )
    db.add(complaint)
    db.add(
        Notification(
            user_id=current_user.id,
            title=f"Grievance Ticket {ticket_no} Submitted",
            message=f"Category: {payload.category}. You can track status updates in the Grievance Center.",
            type="info",
            is_read=False,
            action_url="/grievance",
        )
    )
    db.commit()
    db.refresh(complaint)
    return complaint


@complaints_router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint(
    complaint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id, Complaint.user_id == current_user.id)
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint ticket not found.")
    return complaint


@complaints_router.put("/{complaint_id}/status", response_model=ComplaintOut)
def update_complaint_status(
    complaint_id: int,
    payload: ComplaintStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Demo workflow progression endpoint for hackathon demonstration."""
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id, Complaint.user_id == current_user.id)
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint ticket not found.")
    complaint.status = payload.status
    if payload.resolution_notes is not None:
        complaint.resolution_notes = payload.resolution_notes.strip()
    db.commit()
    db.refresh(complaint)
    return complaint


# ---------- Credit Readiness ----------
@credit_router.get("/readiness")
def get_credit_readiness(
    language: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lang = normalize_lang(language or current_user.preferred_language)
    return compute_credit_readiness(db, current_user.id, lang=lang)


# ---------- Insurance Discovery ----------
@insurance_router.get("/products")
def list_insurance_products(
    category: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(InsuranceProduct)
    if category and category != "All":
        query = query.filter(InsuranceProduct.category == category)
    rows = query.order_by(InsuranceProduct.id.asc()).all()
    return {
        "notice": "SAMPLE EDUCATIONAL INFORMATION ONLY: These are illustrative insurance guides and do NOT represent actual Paytm or partner insurance policies.",
        "products": [
            {
                "id": p.id,
                "slug": p.slug,
                "category": p.category,
                "name": p.name,
                "tagline": p.tagline,
                "coverage_overview": p.coverage_overview,
                "benefits": json.loads(p.benefits_json),
                "exclusions": json.loads(p.exclusions_json),
                "questions_to_ask": json.loads(p.questions_to_ask_json),
                "sample_premium_range": p.sample_premium_range,
                "is_sample": p.is_sample,
            }
            for p in rows
        ],
    }


# ---------- Notifications ----------
@notifications_router.get("", response_model=list[NotificationOut])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )


@notifications_router.put("/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id, Notification.is_read.is_(False)
    ).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@notifications_router.put("/{notif_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif
