from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database.session import Base


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    mobile_number = Column(String(20), unique=True, index=True, nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    preferred_language = Column(String(10), default="en", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    profile = relationship(
        "UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    transactions = relationship(
        "Transaction", back_populates="user", cascade="all, delete-orphan"
    )
    savings_goals = relationship(
        "SavingsGoal", back_populates="user", cascade="all, delete-orphan"
    )
    fraud_alerts = relationship(
        "FraudAlert", back_populates="user", cascade="all, delete-orphan"
    )
    complaints = relationship(
        "Complaint", back_populates="user", cascade="all, delete-orphan"
    )
    chat_messages = relationship(
        "ChatHistory", back_populates="user", cascade="all, delete-orphan"
    )
    financial_summaries = relationship(
        "FinancialSummary", back_populates="user", cascade="all, delete-orphan"
    )
    notifications = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = Column(String(160), nullable=False)
    business_category = Column(String(100), nullable=False)
    business_location = Column(String(160), nullable=False)
    monthly_target_income = Column(Float, default=35000.0, nullable=False)
    upi_consent_enabled = Column(Boolean, default=True, nullable=False)
    onboarding_completed = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    type = Column(String(20), nullable=False)  # 'income' | 'expense'
    amount = Column(Float, nullable=False)
    category = Column(String(60), nullable=False)
    description = Column(String(255), nullable=False)
    merchant_or_party = Column(String(140), nullable=True)
    transaction_ref = Column(String(64), nullable=False, index=True)
    payment_method = Column(String(40), default="UPI", nullable=False)
    transaction_date = Column(DateTime, default=utcnow, index=True, nullable=False)
    is_flagged = Column(Boolean, default=False, nullable=False)
    risk_level = Column(String(20), default="Low", nullable=False)
    is_recurring_bill = Column(Boolean, default=False, nullable=False)
    bill_status = Column(String(20), default="Paid", nullable=False)  # 'Paid' | 'Pending'
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="transactions")
    alerts = relationship("FraudAlert", back_populates="transaction")


class SavingsGoal(Base):
    __tablename__ = "savings_goals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(140), nullable=False)
    target_amount = Column(Float, nullable=False)
    current_amount = Column(Float, default=0.0, nullable=False)
    frequency = Column(String(20), default="monthly", nullable=False)  # 'weekly' | 'monthly'
    target_date = Column(Date, nullable=True)
    status = Column(String(30), default="Active", nullable=False)
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="savings_goals")


class FraudAlert(Base):
    __tablename__ = "fraud_alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="SET NULL"), nullable=True)
    risk_level = Column(String(20), nullable=False)  # 'Low' | 'Medium' | 'High'
    reason = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=False)
    status = Column(String(30), default="Open", nullable=False)  # 'Open' | 'Reported' | 'Reviewed' | 'Dismissed'
    user_reported = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="fraud_alerts")
    transaction = relationship("Transaction", back_populates="alerts")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    ticket_number = Column(String(40), unique=True, index=True, nullable=False)
    category = Column(String(80), nullable=False)
    transaction_ref = Column(String(64), nullable=True)
    description = Column(Text, nullable=False)
    attachment_name = Column(String(200), nullable=True)
    status = Column(String(30), default="Submitted", nullable=False)  # 'Submitted' | 'Under Review' | 'Resolved'
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="complaints")


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    role = Column(String(20), nullable=False)  # 'user' | 'assistant'
    message = Column(Text, nullable=False)
    language = Column(String(10), default="en", nullable=False)
    intent = Column(String(60), nullable=True)
    source_type = Column(String(30), default="rule_based", nullable=False)
    context_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="chat_messages")


class FinancialSummary(Base):
    __tablename__ = "financial_summaries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    period_type = Column(String(20), nullable=False)  # 'daily' | 'weekly' | 'monthly'
    period_label = Column(String(40), nullable=False)
    total_income = Column(Float, default=0.0, nullable=False)
    total_expense = Column(Float, default=0.0, nullable=False)
    net_savings = Column(Float, default=0.0, nullable=False)
    top_category = Column(String(60), nullable=True)
    generated_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="financial_summaries")


class InsuranceProduct(Base):
    __tablename__ = "insurance_products"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, nullable=False)
    category = Column(String(60), nullable=False)
    name = Column(String(160), nullable=False)
    tagline = Column(String(255), nullable=False)
    coverage_overview = Column(Text, nullable=False)
    benefits_json = Column(Text, nullable=False)
    exclusions_json = Column(Text, nullable=False)
    questions_to_ask_json = Column(Text, nullable=False)
    sample_premium_range = Column(String(80), nullable=False)
    is_sample = Column(Boolean, default=True, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(30), default="info", nullable=False)  # 'info' | 'warning' | 'alert' | 'reminder'
    is_read = Column(Boolean, default=False, nullable=False)
    action_url = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
