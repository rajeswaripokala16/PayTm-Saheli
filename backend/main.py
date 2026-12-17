from contextlib import asynccontextmanager
import sys
from pathlib import Path

# Ensure backend directory is on sys.path when launched from repo root or backend/
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.auth import auth_router, profile_router
from api.routes.dashboard_ai import ai_router, dashboard_router
from api.routes.modules import (
    complaints_router,
    credit_router,
    fraud_router,
    insurance_router,
    notifications_router,
    savings_router,
)
from api.routes.transactions import router as transactions_router
from core.config import get_settings
from core.rate_limit import SimpleRateLimitMiddleware
from database.init_db import init_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_database(seed=True)
    yield


settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Paytm Saheli — AI-Powered Multilingual Financial Assistant for Women Entrepreneurs (Hackathon Prototype)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SimpleRateLimitMiddleware, max_per_minute=settings.RATE_LIMIT_PER_MINUTE)

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(transactions_router)
app.include_router(dashboard_router)
app.include_router(ai_router)
app.include_router(fraud_router)
app.include_router(savings_router)
app.include_router(complaints_router)
app.include_router(credit_router)
app.include_router(insurance_router)
app.include_router(notifications_router)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "gemini_configured": settings.gemini_configured,
    }
