import os
import sys
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated temporary SQLite database for tests
TEST_DB_FILE = Path(tempfile.gettempdir()) / "paytm_saheli_pytest.db"
if TEST_DB_FILE.exists():
    TEST_DB_FILE.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_FILE.as_posix()}"
os.environ["GEMINI_API_KEY"] = ""  # Force deterministic rule-based AI fallback in unit tests

from main import app  # noqa: E402
from database.init_db import init_database  # noqa: E402


@pytest.fixture(scope="module")
def client():
    init_database(seed=True)
    with TestClient(app) as c:
        yield c
    if TEST_DB_FILE.exists():
        try:
            TEST_DB_FILE.unlink()
        except OSError:
            pass


def _register_and_token(client: TestClient, email: str, mobile: str, lang: str = "en"):
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Entrepreneur",
            "mobile_number": mobile,
            "email": email,
            "password": "Password123!",
            "business_name": "Test Craft Store",
            "business_category": "Handicrafts",
            "preferred_language": lang,
            "business_location": "Warangal, Telangana",
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return data["access_token"], data["user"]


def test_health_endpoint(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_auth_register_login_and_demo_account(client: TestClient):
    # Demo account login
    resp = client.post(
        "/api/auth/login",
        json={"identifier": "lakshmi@saheli.demo", "password": "Saheli@123"},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "lakshmi@saheli.demo"

    # Unauthenticated check
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401


def test_transaction_crud_dashboard_and_user_isolation(client: TestClient):
    token_a, _ = _register_and_token(client, "user_a@test.demo", "9000011111", "en")
    token_b, _ = _register_and_token(client, "user_b@test.demo", "9000022222", "te")

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A adds income and expense (auto-categorized)
    inc_resp = client.post(
        "/api/transactions",
        headers=headers_a,
        json={
            "type": "income",
            "amount": 12000,
            "description": "Festive saree order payment received",
            "merchant_or_party": "Customer Ananya",
            "payment_method": "UPI",
        },
    )
    assert inc_resp.status_code == 201
    inc_tx = inc_resp.json()
    assert inc_tx["category"] == "Sales"

    exp_resp = client.post(
        "/api/transactions",
        headers=headers_a,
        json={
            "type": "expense",
            "amount": 2500,
            "description": "Silk thread and fabric restock",
            "merchant_or_party": "Wholesale Mart",
            "payment_method": "UPI",
        },
    )
    assert exp_resp.status_code == 201
    exp_tx = exp_resp.json()
    assert exp_tx["category"] == "Inventory"

    # Dashboard calculations for User A
    dash = client.get("/api/dashboard/summary", headers=headers_a)
    assert dash.status_code == 200
    summary = dash.json()
    assert summary["total_income"] == 12000.0
    assert summary["total_expenses"] == 2500.0
    assert summary["available_balance"] == 9500.0
    assert summary["monthly_savings"] == 9500.0

    # Isolation: User B cannot see or edit or delete User A's transaction
    b_list = client.get("/api/transactions", headers=headers_b).json()
    assert all(t["id"] != inc_tx["id"] for t in b_list)

    b_edit = client.put(
        f"/api/transactions/{inc_tx['id']}",
        headers=headers_b,
        json={"amount": 999},
    )
    assert b_edit.status_code == 404

    b_del = client.delete(f"/api/transactions/{inc_tx['id']}", headers=headers_b)
    assert b_del.status_code == 404

    # User A updates and deletes their expense
    upd = client.put(
        f"/api/transactions/{exp_tx['id']}",
        headers=headers_a,
        json={"amount": 3000},
    )
    assert upd.status_code == 200
    assert upd.json()["amount"] == 3000.0

    charts = client.get("/api/dashboard/charts", headers=headers_a)
    assert charts.status_code == 200
    assert charts.json()["summaries"]["monthly"]["income"] == 12000.0
    assert charts.json()["summaries"]["monthly"]["expense"] == 3000.0


def test_fraud_detection_and_reporting(client: TestClient):
    token, _ = _register_and_token(client, "fraud_user@test.demo", "9000033333", "en")
    headers = {"Authorization": f"Bearer {token}"}

    # Seed normal expenses
    for i in range(3):
        client.post(
            "/api/transactions",
            headers=headers,
            json={
                "type": "expense",
                "amount": 1200,
                "description": f"Regular stock item {i}",
                "payment_method": "UPI",
            },
        )

    # Create unusually high transaction (should trigger High risk alert)
    anom = client.post(
        "/api/transactions",
        headers=headers,
        json={
            "type": "expense",
            "amount": 25000,
            "description": "Urgent unknown vendor transfer",
            "merchant_or_party": "Unknown Merchant",
            "payment_method": "UPI",
        },
    )
    assert anom.status_code == 201
    anom_tx = anom.json()
    assert anom_tx["is_flagged"] is True
    assert anom_tx["risk_level"] == "High"

    alerts_resp = client.get("/api/fraud/alerts", headers=headers)
    assert alerts_resp.status_code == 200
    alerts = alerts_resp.json()
    assert len(alerts) >= 1
    assert alerts[0]["risk_level"] == "High"

    # Analyze & Report
    analyze = client.post("/api/fraud/analyze", headers=headers)
    assert analyze.status_code == 200

    rep = client.post(
        "/api/fraud/report",
        headers=headers,
        json={"alert_id": alerts[0]["id"], "reason": "Did not authorize"},
    )
    assert rep.status_code == 200
    assert rep.json()["status"] == "Reported"
    assert rep.json()["user_reported"] is True


def test_ai_multilingual_savings_credit_complaints_insurance(client: TestClient):
    # Use seeded Lakshmi demo account
    login = client.post(
        "/api/auth/login",
        json={"identifier": "lakshmi@saheli.demo", "password": "Saheli@123"},
    )
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # AI chat in English, Telugu, Hindi, Tamil
    for lang, q in [
        ("en", "How much did I spend this month?"),
        ("te", "ఈ నెల నేను ఎంత ఖర్చు చేశాను?"),
        ("hi", "इस महीने मैंने कितना खर्च किया?"),
        ("ta", "இந்த மாதம் நான் எவ்வளவு செலவு செய்தேன்?"),
    ]:
        ai_resp = client.post(
            "/api/ai/chat",
            headers=headers,
            json={"message": q, "language": lang},
        )
        assert ai_resp.status_code == 200
        body = ai_resp.json()
        assert body["language"] == lang
        assert body["source_type"] == "rule_based"
        assert "₹" in body["reply"]
        assert body["facts_used"]["monthly_expenses_inr"] > 0

    # Savings recommendation & goal CRUD
    rec = client.get("/api/savings/recommendation", headers=headers)
    assert rec.status_code == 200
    assert rec.json()["suggested_monthly_target"] >= 500

    goal = client.post(
        "/api/savings/goals",
        headers=headers,
        json={"title": "Sewing Machine", "target_amount": 10000, "current_amount": 2000, "frequency": "monthly"},
    )
    assert goal.status_code == 201
    goal_id = goal.json()["id"]

    upd_goal = client.put(
        f"/api/savings/goals/{goal_id}",
        headers=headers,
        json={"add_amount": 1500},
    )
    assert upd_goal.status_code == 200
    assert upd_goal.json()["current_amount"] == 3500.0

    # Credit readiness
    credit = client.get("/api/credit/readiness", headers=headers)
    assert credit.status_code == 200
    assert credit.json()["is_official_credit_score"] is False
    assert 0 <= credit.json()["readiness_indicator"] <= 100

    # Insurance products
    ins = client.get("/api/insurance/products", headers=headers)
    assert ins.status_code == 200
    assert len(ins.json()["products"]) >= 5

    # Complaints
    comp = client.post(
        "/api/complaints",
        headers=headers,
        json={
            "category": "Payment Dispute",
            "transaction_ref": "TXN12345",
            "description": "Demo test complaint about unrecognized transaction.",
        },
    )
    assert comp.status_code == 201
    comp_id = comp.json()["id"]
    assert comp.json()["status"] == "Submitted"

    st = client.put(
        f"/api/complaints/{comp_id}/status",
        headers=headers,
        json={"status": "Resolved", "resolution_notes": "Demo resolved."},
    )
    assert st.status_code == 200
    assert st.json()["status"] == "Resolved"
