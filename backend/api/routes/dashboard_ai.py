from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from api.deps import get_current_user
from database.session import get_db
from models.models import ChatHistory, User
from schemas.schemas import AIChatRequest, AIChatResponse, ChatHistoryOut
from services.ai_service import process_ai_chat
from services.financial_service import get_dashboard_charts, get_dashboard_summary
from utils.localization import normalize_lang

dashboard_router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])
ai_router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@dashboard_router.get("/summary")
def dashboard_summary(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tx_type: Optional[str] = Query(None, alias="type"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s_dt = None
    e_dt = None
    if start_date:
        try:
            s_dt = datetime.fromisoformat(start_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date")
    if end_date:
        try:
            e_dt = datetime.fromisoformat(end_date)
            if len(end_date) == 10:
                e_dt = e_dt.replace(hour=23, minute=59, second=59)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date")

    return get_dashboard_summary(
        db,
        current_user.id,
        start_date=s_dt,
        end_date=e_dt,
        category=category,
        tx_type=tx_type,
    )


@dashboard_router.get("/charts")
def dashboard_charts(
    period: str = Query("monthly"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_dashboard_charts(db, current_user.id, period=period)


@ai_router.post("/chat", response_model=AIChatResponse)
async def ai_chat(
    payload: AIChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = await process_ai_chat(
        db,
        current_user,
        payload.message,
        requested_lang=payload.language,
    )
    return AIChatResponse(**result)


@ai_router.post("/financial-summary", response_model=AIChatResponse)
async def ai_financial_summary(
    language: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lang = normalize_lang(language or current_user.preferred_language)
    prompts = {
        "en": "Give me a clear summary of my business income, expenses, and savings this month.",
        "te": "ఈ నెల నా వ్యాపార ఆదాయం, ఖర్చులు మరియు పొదుపు సారాంశం చెప్పండి.",
        "hi": "इस महीने मेरी व्यावसायिक आय, खर्च और बचत का सारांश बताएं।",
        "ta": "இந்த மாத என் வணிக வருமானம், செலவு மற்றும் சேமிப்பு சுருக்கத்தை சொல்லுங்கள்.",
    }
    result = await process_ai_chat(db, current_user, prompts[lang], requested_lang=lang)
    return AIChatResponse(**result)


@ai_router.get("/history", response_model=list[ChatHistoryOut])
def ai_history(
    limit: int = Query(40, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(rows))
