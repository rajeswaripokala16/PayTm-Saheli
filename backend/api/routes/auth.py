from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from api.deps import get_current_user
from core.security import create_access_token, hash_password, verify_password
from database.session import get_db
from models.models import Notification, User, UserProfile
from schemas.schemas import (
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)

auth_router = APIRouter(prefix="/api/auth", tags=["Authentication"])
profile_router = APIRouter(prefix="/api/profile", tags=["Profile"])


@auth_router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = (
        db.query(User)
        .filter(
            or_(
                User.email == payload.email.lower().strip(),
                User.mobile_number == payload.mobile_number.strip(),
            )
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email or mobile number already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        mobile_number=payload.mobile_number.strip(),
        email=payload.email.lower().strip(),
        hashed_password=hash_password(payload.password),
        preferred_language=payload.preferred_language,
        is_active=True,
    )
    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        business_name=payload.business_name.strip(),
        business_category=payload.business_category.strip(),
        business_location=payload.business_location.strip(),
        monthly_target_income=35000.0,
        upi_consent_enabled=True,
        onboarding_completed=True,
    )
    db.add(profile)
    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to Paytm Saheli!",
            message=f"Your business workspace for {payload.business_name.strip()} is ready. Start by adding transactions or asking Saheli.",
            type="info",
            is_read=False,
            action_url="/assistant",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@auth_router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            or_(
                User.email == ident.lower(),
                User.mobile_number == ident,
            )
        )
        .first()
    )
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/mobile number or password.",
        )

    token = create_access_token(subject=user.id)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@auth_router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@profile_router.get("", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@profile_router.put("", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language

    profile = current_user.profile
    if not profile:
        profile = UserProfile(
            user_id=current_user.id,
            business_name=payload.business_name or "My Business",
            business_category=payload.business_category or "Retail",
            business_location=payload.business_location or "India",
        )
        db.add(profile)
        db.flush()

    if payload.business_name is not None:
        profile.business_name = payload.business_name.strip()
    if payload.business_category is not None:
        profile.business_category = payload.business_category.strip()
    if payload.business_location is not None:
        profile.business_location = payload.business_location.strip()
    if payload.monthly_target_income is not None:
        profile.monthly_target_income = payload.monthly_target_income
    if payload.upi_consent_enabled is not None:
        profile.upi_consent_enabled = payload.upi_consent_enabled

    db.commit()
    db.refresh(current_user)
    return current_user
