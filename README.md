# Paytm Saheli — AI-Powered Multilingual Financial Assistant for Women Entrepreneurs

**Tagline:** *Your Money. Your Voice. Your Confidence.*

Paytm Saheli is a full-stack hackathon prototype inspired by the **Cross-Cutting Plays** theme:
1. **Trust as a Product Feature** — Proactive anomaly detection, plain-language risk explanations, safety actions, and grievance tracking.
2. **Conversations, Not Screens** — Voice & chat financial assistant in Telugu, Hindi, Tamil, and English grounded in verified user database records.
3. **Underserved Segment Bundle** — A unified BFSI companion for women micro-entrepreneurs across daily ledger tracking, smart savings, credit-readiness education, and sample insurance discovery.

> **Disclaimer:** This is a hackathon educational prototype using synthetic/demo data. It is not connected to live Paytm payments, bank accounts, loan approvals, or IRDAI insurance underwriting.

---

## Project Structure

```text
PayTm/
├── backend/
│   ├── api/                 # JWT dependencies & modular REST routers
│   ├── core/                # Settings, bcrypt/JWT security, rate limiting
│   ├── database/            # SQLAlchemy session, init_db.py, synthetic seed.py
│   ├── models/              # 10 SQLAlchemy ORM tables
│   ├── schemas/             # Pydantic validation schemas
│   ├── services/            # AI assistant, categorizer, financial, fraud, savings, credit
│   ├── tests/               # Pytest API & isolation tests
│   ├── utils/               # Multilingual disclaimers & helpers
│   ├── main.py              # FastAPI entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI primitives, TransactionModal, LanguageSwitcher
│   │   ├── context/         # AuthContext & LanguageContext
│   │   ├── hooks/           # Web Speech Recognition & Speech Synthesis hook
│   │   ├── layouts/         # Responsive DashboardLayout (sidebar + mobile nav)
│   │   ├── pages/           # All 15 pages
│   │   ├── services/        # Axios API client
│   │   └── translations/    # Centralized EN / TE / HI / TA dictionary
│   └── package.json
├── database/
│   ├── schema_mysql.sql     # MySQL 8.0+ DDL schema
│   └── paytm_saheli.db      # Local SQLite fallback database (auto-created)
├── docs/
│   ├── API.md
│   ├── DATABASE_SETUP.md
│   └── TEST_PLAN.md
└── .env.example
```

---

## Quick Start

### 1. Backend Setup
```powershell
cd d:\PayTm
copy .env.example .env
python -m venv backend\.venv
backend\.venv\Scripts\activate
pip install -r backend\requirements.txt
python backend\database\init_db.py
cd backend
uvicorn main:app --reload --port 8000
```
API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup
```powershell
cd d:\PayTm\frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Credentials (Password for all: `Saheli@123`)

| Persona | Email | Mobile | Business | Default Language |
|---|---|---|---|---|
| **Lakshmi Devi** | `lakshmi@saheli.demo` | `9848011223` | Lakshmi Boutique & Tailoring (Hyderabad) | English |
| **Padma Reddy** | `padma@saheli.demo` | `9989055443` | Padma Handloom Sarees (Vijayawada) | Telugu (`తెలుగు`) |
| **Sunita Sharma** | `sunita@saheli.demo` | `9829044556` | Sunita Kirana & Daily Needs (Jaipur) | Hindi (`हिन्दी`) |
| **Kavitha Murugan** | `kavitha@saheli.demo` | `9443077889` | Kavitha Homemade Snacks (Madurai) | Tamil (`தமிழ்`) |

---

## Enabling Google Gemini AI (Optional)
Set `GEMINI_API_KEY=<your_key>` in `.env`. When `GEMINI_API_KEY` is blank or unreachable, the backend automatically switches to its multilingual rule-based engine grounded in the authenticated user's exact SQLite/MySQL figures.

---

## Running Tests
```powershell
cd d:\PayTm
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
npm --prefix frontend run build
```
