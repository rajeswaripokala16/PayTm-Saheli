# Paytm Saheli — REST API Documentation

Base URL (local dev): `http://127.0.0.1:8000` (interactive Swagger UI at `/docs`).
All protected endpoints require `Authorization: Bearer <jwt_token>`.

## Health
- `GET /health` — Returns `{ status, app, gemini_configured }`.

## Authentication & Profile
- `POST /api/auth/register` — Register user + business profile; returns JWT & user object.
- `POST /api/auth/login` — Login using `identifier` (email or mobile) and `password`.
- `GET /api/auth/me` — Get current authenticated user & profile.
- `GET /api/profile` — Get current user & business profile.
- `PUT /api/profile` — Update user name, language preference (`en`/`te`/`hi`/`ta`), business details, and data-insights consent.

## Transactions
- `GET /api/transactions` — List authenticated user's transactions. Query params: `search`, `category`, `type`, `start_date`, `end_date`, `flagged_only`.
- `POST /api/transactions` — Create income/expense with automatic categorization and real-time anomaly evaluation.
- `PUT /api/transactions/{id}` — Update user-owned transaction.
- `DELETE /api/transactions/{id}` — Delete user-owned transaction.

## Dashboard
- `GET /api/dashboard/summary` — Totals, monthly net surplus, recent transactions, open alerts, pending bills (supports `start_date`, `end_date`, `category`, `type`).
- `GET /api/dashboard/charts` — Monthly, weekly, daily income-vs-expense series, category breakdown, and period summaries.

## AI Saheli Assistant
- `POST /api/ai/chat` — Body: `{ message, language? }`. Detects intent, gathers verified DB figures for the authenticated user, calls Gemini (or multilingual rule-based fallback), persists chat history, and returns reply + `facts_used` + `disclaimer`.
- `POST /api/ai/financial-summary` — Generates an instant monthly financial overview in the requested language.
- `GET /api/ai/history` — Returns recent chat history for the authenticated user.

## Trust & Fraud Alerts
- `GET /api/fraud/alerts` — List user's fraud alerts with transaction metadata.
- `POST /api/fraud/analyze` — Run statistical + pattern anomaly scan across user's expense history.
- `POST /api/fraud/report` — Report a suspicious transaction or escalate an alert.
- `GET /api/fraud/disclaimer` — Returns localized fraud-awareness disclaimer.

## Savings Planner
- `GET /api/savings/recommendation` — Computes suggested monthly/weekly savings target and plain-language explanation from user's cash flow.
- `GET /api/savings/goals` — List user's savings goals.
- `POST /api/savings/goals` — Create a savings goal.
- `PUT /api/savings/goals/{id}` — Update or add progress (`add_amount`) to a savings goal.
- `DELETE /api/savings/goals/{id}` — Delete a savings goal.

## Credit Readiness
- `GET /api/credit/readiness` — Educational readiness indicator (0–100, non-official), factor breakdown, document checklist, and guidance.

## Insurance Discovery
- `GET /api/insurance/products` — Sample educational insurance guides (`Health Insurance`, `Shop Insurance`, `Business Insurance`, `Personal Accident Insurance`, `Asset Protection`).

## Grievance & Notifications
- `GET /api/complaints` — List user's simulated grievance tickets.
- `POST /api/complaints` — Submit a simulated complaint (`Submitted`).
- `GET /api/complaints/{id}` — Get ticket details.
- `PUT /api/complaints/{id}/status` — Advance demo ticket status (`Submitted` / `Under Review` / `Resolved`).
- `GET /api/notifications` — List user notifications.
- `PUT /api/notifications/{id}/read` — Mark a notification read.
- `PUT /api/notifications/read-all` — Mark all notifications read.
