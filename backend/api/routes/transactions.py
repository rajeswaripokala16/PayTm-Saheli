from datetime import datetime, timezone
from typing import Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from api.deps import get_current_user
from database.session import get_db
from models.models import Transaction, User
from schemas.schemas import TransactionCreate, TransactionOut, TransactionUpdate
from services.categorizer import auto_categorize
from services.fraud_service import evaluate_single_transaction

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])


@router.get("", response_model=list[TransactionOut])
def list_transactions(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tx_type: Optional[str] = Query(None, alias="type"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    flagged_only: bool = Query(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)

    if category and category != "All":
        query = query.filter(Transaction.category == category)
    if tx_type and tx_type in ("income", "expense"):
        query = query.filter(Transaction.type == tx_type)
    if flagged_only:
        query = query.filter(Transaction.is_flagged.is_(True))
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Transaction.description.ilike(like),
                Transaction.merchant_or_party.ilike(like),
                Transaction.transaction_ref.ilike(like),
                Transaction.category.ilike(like),
            )
        )
    if start_date:
        try:
            dt = datetime.fromisoformat(start_date)
            query = query.filter(Transaction.transaction_date >= dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format.")
    if end_date:
        try:
            dt = datetime.fromisoformat(end_date)
            if len(end_date) == 10:
                dt = dt.replace(hour=23, minute=59, second=59)
            query = query.filter(Transaction.transaction_date <= dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format.")

    return query.order_by(Transaction.transaction_date.desc()).all()


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resolved_category = auto_categorize(
        payload.type,
        payload.description,
        payload.merchant_or_party,
        payload.category,
    )
    tx_date = payload.transaction_date or datetime.now(timezone.utc).replace(tzinfo=None)
    if tx_date.tzinfo is not None:
        tx_date = tx_date.replace(tzinfo=None)

    tx = Transaction(
        user_id=current_user.id,
        type=payload.type,
        amount=round(payload.amount, 2),
        category=resolved_category,
        description=payload.description.strip(),
        merchant_or_party=payload.merchant_or_party.strip() if payload.merchant_or_party else None,
        transaction_ref=f"TXN{current_user.id}{uuid.uuid4().hex[:7].upper()}",
        payment_method=payload.payment_method,
        transaction_date=tx_date,
        is_recurring_bill=payload.is_recurring_bill,
        bill_status=payload.bill_status,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    # Run real-time anomaly detection on new expense
    evaluate_single_transaction(db, tx, lang=current_user.preferred_language)
    db.refresh(tx)
    return tx


@router.put("/{tx_id}", response_model=TransactionOut)
def update_transaction(
    tx_id: int,
    payload: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = (
        db.query(Transaction)
        .filter(Transaction.id == tx_id, Transaction.user_id == current_user.id)
        .first()
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    if payload.type is not None:
        tx.type = payload.type
    if payload.amount is not None:
        tx.amount = round(payload.amount, 2)
    if payload.description is not None:
        tx.description = payload.description.strip()
    if payload.merchant_or_party is not None:
        tx.merchant_or_party = payload.merchant_or_party.strip()
    if payload.category is not None:
        tx.category = auto_categorize(tx.type, tx.description, tx.merchant_or_party, payload.category)
    if payload.payment_method is not None:
        tx.payment_method = payload.payment_method
    if payload.transaction_date is not None:
        dt = payload.transaction_date
        tx.transaction_date = dt.replace(tzinfo=None) if dt.tzinfo else dt
    if payload.is_recurring_bill is not None:
        tx.is_recurring_bill = payload.is_recurring_bill
    if payload.bill_status is not None:
        tx.bill_status = payload.bill_status

    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{tx_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    tx_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = (
        db.query(Transaction)
        .filter(Transaction.id == tx_id, Transaction.user_id == current_user.id)
        .first()
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    db.delete(tx)
    db.commit()
    return None
