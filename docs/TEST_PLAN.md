# Paytm Saheli — Test & Verification Plan

## 1. Automated Backend Tests (`backend/tests/test_api.py`)
Run with:
```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
Verified coverage:
- `test_health_endpoint`: Verifies `/health` status.
- `test_auth_register_login_and_demo_account`: Verifies registration, demo login, JWT `/api/auth/me`, and `401` on missing token.
- `test_transaction_crud_dashboard_and_user_isolation`: Verifies income/expense auto-categorization, dashboard math, transaction update, and strict cross-user isolation (`404` when User B attempts to read/edit/delete User A's records).
- `test_fraud_detection_and_reporting`: Verifies automatic High-risk flagging of ₹25,000 outlier expense, `/api/fraud/analyze`, and `/api/fraud/report`.
- `test_ai_multilingual_savings_credit_complaints_insurance`: Verifies AI responses in English, Telugu, Hindi, and Tamil grounded in DB figures, savings goal CRUD, educational credit readiness, sample insurance products, and complaint submission/tracking.

## 2. Frontend Build Verification
```powershell
npm --prefix frontend run build
```

## 3. Live Full-Stack Integration Verification
Start backend (`uvicorn main:app --port 8000`) and frontend (`npm --prefix frontend run dev -- --port 5173`) and verify:
- Registration & login flows
- Dashboard summary & charts populated from database
- AI Assistant chat in EN/TE/HI/TA + voice mic/speaker UI
- Fraud alert flagging, scanning, and reporting
- Grievance ticket submission and status progression
- Savings goal creation and progress logging
- Credit readiness & sample insurance guides
