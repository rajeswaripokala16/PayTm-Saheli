from datetime import date, datetime
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


LanguageCode = Literal["en", "te", "hi", "ta"]


# ---------- Auth & Profile ----------
class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    mobile_number: str = Field(..., min_length=10, max_length=20)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    business_name: str = Field(..., min_length=2, max_length=160)
    business_category: str = Field(..., min_length=2, max_length=100)
    preferred_language: LanguageCode = "en"
    business_location: str = Field(..., min_length=2, max_length=160)

    @field_validator("mobile_number")
    @classmethod
    def clean_mobile(cls, v: str) -> str:
        cleaned = v.strip()
        digits = "".join(ch for ch in cleaned if ch.isdigit())
        if len(digits) < 10:
            raise ValueError("Mobile number must contain at least 10 digits")
        return cleaned


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=160)  # email or mobile
    password: str = Field(..., min_length=1, max_length=128)


class ProfileOut(BaseModel):
    business_name: str
    business_category: str
    business_location: str
    monthly_target_income: float
    upi_consent_enabled: bool
    onboarding_completed: bool

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    id: int
    full_name: str
    mobile_number: str
    email: str
    preferred_language: str
    is_active: bool
    created_at: datetime
    profile: Optional[ProfileOut] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    preferred_language: Optional[LanguageCode] = None
    business_name: Optional[str] = Field(None, min_length=2, max_length=160)
    business_category: Optional[str] = Field(None, min_length=2, max_length=100)
    business_location: Optional[str] = Field(None, min_length=2, max_length=160)
    monthly_target_income: Optional[float] = Field(None, gt=0)
    upi_consent_enabled: Optional[bool] = None


# ---------- Transactions ----------
TransactionType = Literal["income", "expense"]
TransactionCategory = Literal[
    "Sales",
    "Inventory",
    "Transportation",
    "Electricity",
    "Rent",
    "Food",
    "Marketing",
    "Other",
]


class TransactionCreate(BaseModel):
    type: TransactionType
    amount: float = Field(..., gt=0, le=10000000)
    category: Optional[str] = None
    description: str = Field(..., min_length=2, max_length=255)
    merchant_or_party: Optional[str] = Field(None, max_length=140)
    payment_method: str = Field(default="UPI", max_length=40)
    transaction_date: Optional[datetime] = None
    is_recurring_bill: bool = False
    bill_status: Literal["Paid", "Pending"] = "Paid"


class TransactionUpdate(BaseModel):
    type: Optional[TransactionType] = None
    amount: Optional[float] = Field(None, gt=0, le=10000000)
    category: Optional[str] = None
    description: Optional[str] = Field(None, min_length=2, max_length=255)
    merchant_or_party: Optional[str] = Field(None, max_length=140)
    payment_method: Optional[str] = Field(None, max_length=40)
    transaction_date: Optional[datetime] = None
    is_recurring_bill: Optional[bool] = None
    bill_status: Optional[Literal["Paid", "Pending"]] = None


class TransactionOut(BaseModel):
    id: int
    user_id: int
    type: str
    amount: float
    category: str
    description: str
    merchant_or_party: Optional[str]
    transaction_ref: str
    payment_method: str
    transaction_date: datetime
    is_flagged: bool
    risk_level: str
    is_recurring_bill: bool
    bill_status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Fraud Alerts ----------
class FraudAlertOut(BaseModel):
    id: int
    user_id: int
    transaction_id: Optional[int]
    risk_level: str
    reason: str
    recommended_action: str
    status: str
    user_reported: bool
    created_at: datetime
    transaction_ref: Optional[str] = None
    transaction_amount: Optional[float] = None
    transaction_description: Optional[str] = None

    model_config = {"from_attributes": True}


class FraudReportRequest(BaseModel):
    transaction_id: Optional[int] = None
    alert_id: Optional[int] = None
    reason: Optional[str] = Field(None, max_length=500)
    language: LanguageCode = "en"


# ---------- Savings Goals ----------
class SavingsGoalCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=140)
    target_amount: float = Field(..., gt=0, le=10000000)
    current_amount: float = Field(default=0.0, ge=0, le=10000000)
    frequency: Literal["weekly", "monthly"] = "monthly"
    target_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=255)


class SavingsGoalUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=140)
    target_amount: Optional[float] = Field(None, gt=0, le=10000000)
    current_amount: Optional[float] = Field(None, ge=0, le=10000000)
    add_amount: Optional[float] = Field(None, gt=0, le=10000000)
    frequency: Optional[Literal["weekly", "monthly"]] = None
    target_date: Optional[date] = None
    status: Optional[Literal["Active", "Completed", "Paused"]] = None
    notes: Optional[str] = Field(None, max_length=255)


class SavingsGoalOut(BaseModel):
    id: int
    user_id: int
    title: str
    target_amount: float
    current_amount: float
    frequency: str
    target_date: Optional[date]
    status: str
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Complaints ----------
class ComplaintCreate(BaseModel):
    category: str = Field(..., min_length=2, max_length=80)
    transaction_ref: Optional[str] = Field(None, max_length=64)
    description: str = Field(..., min_length=10, max_length=2000)
    attachment_name: Optional[str] = Field(None, max_length=200)


class ComplaintStatusUpdate(BaseModel):
    status: Literal["Submitted", "Under Review", "Resolved"]
    resolution_notes: Optional[str] = Field(None, max_length=1000)


class ComplaintOut(BaseModel):
    id: int
    user_id: int
    ticket_number: str
    category: str
    transaction_ref: Optional[str]
    description: str
    attachment_name: Optional[str]
    status: str
    resolution_notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- AI Assistant ----------
class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language: Optional[LanguageCode] = None


class AIChatResponse(BaseModel):
    reply: str
    language: str
    intent: str
    source_type: str  # 'gemini' | 'rule_based'
    facts_used: dict[str, Any]
    disclaimer: str
    chat_id: int


class ChatHistoryOut(BaseModel):
    id: int
    role: str
    message: str
    language: str
    intent: Optional[str]
    source_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Notifications ----------
class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    action_url: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
