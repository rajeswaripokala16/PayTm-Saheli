from datetime import date, datetime, timedelta, timezone
import json
from sqlalchemy.orm import Session

from core.security import hash_password
from models.models import (
    ChatHistory,
    Complaint,
    FinancialSummary,
    FraudAlert,
    InsuranceProduct,
    Notification,
    SavingsGoal,
    Transaction,
    User,
    UserProfile,
)


def _now_utc() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def seed_insurance_products(db: Session) -> None:
    """Seed 5 educational sample insurance products if not present."""
    if db.query(InsuranceProduct).count() > 0:
        return

    products = [
        {
            "slug": "saheli-swasthya-health",
            "category": "Health Insurance",
            "name": "Sample Health Protection Plan (Women & Family)",
            "tagline": "Educational example of hospitalization and maternity-friendly health cover.",
            "coverage_overview": "Covers inpatient hospitalization expenses, pre- and post-hospitalization care, and day-care medical procedures up to the chosen sum insured.",
            "benefits_json": json.dumps([
                "Cashless hospitalization at network hospitals (subject to insurer policy terms)",
                "Covers room rent, ICU charges, doctor fees, and diagnostic tests",
                "Optional family floater cover for spouse and children",
                "Annual preventive health check-up in select sample plans",
            ]),
            "exclusions_json": json.dumps([
                "Pre-existing illnesses during the initial waiting period (typically 24-48 months)",
                "Cosmetic procedures or non-prescribed supplements",
                "Expenses outside policy coverage limits or non-network exclusions",
            ]),
            "questions_to_ask_json": json.dumps([
                "What is the waiting period for pre-existing conditions?",
                "Are there any room-rent sub-limits or co-payment clauses?",
                "Which nearby hospitals offer cashless claims under this insurer?",
                "Who is the IRDAI-registered insurer underwriting this policy?",
            ]),
            "sample_premium_range": "Sample range: ₹350 – ₹750 / month",
        },
        {
            "slug": "saheli-shop-shield",
            "category": "Shop Insurance",
            "name": "Sample Small Shop & Stock Shield",
            "tagline": "Educational example of protection for shop inventory, furniture, and cash counter.",
            "coverage_overview": "Protects small retail shops, boutiques, and kirana stores against fire, burglary, natural calamities, and accidental damage to business stock.",
            "benefits_json": json.dumps([
                "Covers raw materials, finished goods, shelves, and billing equipment",
                "Fire, lightning, flood, and storm damage protection",
                "Burglary and forced-entry theft cover for shop stock",
                "Optional add-on for cash-in-safe or cash-in-transit",
            ]),
            "exclusions_json": json.dumps([
                "Losses due to unexplained stock shortages or normal wear and tear",
                "Unattended shop left unlocked or willful negligence",
                "Losses during war or illegal business operations",
            ]),
            "questions_to_ask_json": json.dumps([
                "Does the cover value my stock at purchase cost or selling price?",
                "Is water/monsoon damage included in the base policy?",
                "What documents are needed for a stock claim (invoices, register)?",
            ]),
            "sample_premium_range": "Sample range: ₹180 – ₹450 / month",
        },
        {
            "slug": "saheli-business-continuity",
            "category": "Business Insurance",
            "name": "Sample Micro-Business Protection Cover",
            "tagline": "Educational example of combined liability and business interruption awareness.",
            "coverage_overview": "Designed to help home-based and micro-enterprises understand how combined property and short-term interruption cover works after an insured event.",
            "benefits_json": json.dumps([
                "Protection for business tools, sewing machines, kitchen equipment, or laptops",
                "Basic third-party injury/property liability coverage at business premises",
                "Fixed daily allowance during temporary shop closure due to insured damage (in select plans)",
            ]),
            "exclusions_json": json.dumps([
                "Normal business slowdown or seasonal drop in customer demand",
                "Mechanical breakdown without an external insured peril (unless add-on bought)",
                "Unregistered or undisclosed high-risk activities",
            ]),
            "questions_to_ask_json": json.dumps([
                "Are home-based workspaces covered or only commercial shopfronts?",
                "How many days is the deductible/waiting period for business interruption?",
                "What is the claim settlement turnaround time?",
            ]),
            "sample_premium_range": "Sample range: ₹250 – ₹600 / month",
        },
        {
            "slug": "saheli-personal-accident",
            "category": "Personal Accident Insurance",
            "name": "Sample Personal Accident & Income Guard",
            "tagline": "Educational example of low-cost accident cover for self-employed women.",
            "coverage_overview": "Provides financial support in case of accidental death, permanent disability, or temporary total disability that stops a woman entrepreneur from working.",
            "benefits_json": json.dumps([
                "Lump-sum payout for accidental permanent total or partial disability",
                "Weekly/monthly temporary disability income support in select sample plans",
                "24x7 worldwide accident protection at very affordable premiums",
            ]),
            "exclusions_json": json.dumps([
                "Natural illness or non-accidental medical conditions",
                "Self-inflicted injuries or accidents under the influence of alcohol",
                "High-risk adventure sports unless specifically covered",
            ]),
            "questions_to_ask_json": json.dumps([
                "Does it include weekly compensation if an injury prevents shop work?",
                "Are accidental outpatient fractures or ambulance costs included?",
                "How should nominees be updated and informed?",
            ]),
            "sample_premium_range": "Sample range: ₹50 – ₹150 / month",
        },
        {
            "slug": "saheli-asset-protection",
            "category": "Asset Protection",
            "name": "Sample Tools, Phone & Equipment Cover",
            "tagline": "Educational example of cover for essential income-generating business assets.",
            "coverage_overview": "Focuses on protecting vital business assets such as smartphones used for UPI payments, tailoring machines, refrigerators, mixers, or POS devices.",
            "benefits_json": json.dumps([
                "Covers accidental physical damage and liquid spills for listed equipment",
                "Electrical surge and short-circuit repair support",
                "Replacement or repair valuation based on invoice age",
            ]),
            "exclusions_json": json.dumps([
                "Lost or misplaced items without evidence of theft",
                "Gradual battery degradation or software bugs",
                "Unauthorized third-party repairs before claim inspection",
            ]),
            "questions_to_ask_json": json.dumps([
                "What depreciation percentage applies each year on electronics?",
                "Is a purchase invoice mandatory at the time of buying or claiming?",
                "How many claims are permitted in a single policy year?",
            ]),
            "sample_premium_range": "Sample range: ₹120 – ₹320 / month",
        },
    ]

    for p in products:
        db.add(InsuranceProduct(**p, is_sample=True))
    db.commit()


def seed_demo_users(db: Session) -> None:
    """Seed realistic hackathon demo accounts and synthetic financial histories."""
    if db.query(User).count() > 0:
        return

    now = _now_utc()
    demo_password_hash = hash_password("Saheli@123")

    users_spec = [
        {
            "full_name": "Lakshmi Devi",
            "mobile_number": "9848011223",
            "email": "lakshmi@saheli.demo",
            "preferred_language": "en",
            "business_name": "Lakshmi Boutique & Tailoring",
            "business_category": "Tailoring & Apparel",
            "business_location": "Hyderabad, Telangana",
            "monthly_target_income": 45000.0,
            "tx_pattern": "boutique",
        },
        {
            "full_name": "Padma Reddy",
            "mobile_number": "9989055443",
            "email": "padma@saheli.demo",
            "preferred_language": "te",
            "business_name": "Padma Handloom Sarees",
            "business_category": "Handloom & Retail",
            "business_location": "Vijayawada, Andhra Pradesh",
            "monthly_target_income": 55000.0,
            "tx_pattern": "handloom",
        },
        {
            "full_name": "Sunita Sharma",
            "mobile_number": "9829044556",
            "email": "sunita@saheli.demo",
            "preferred_language": "hi",
            "business_name": "Sunita Kirana & Daily Needs",
            "business_category": "Kirana & Grocery",
            "business_location": "Jaipur, Rajasthan",
            "monthly_target_income": 50000.0,
            "tx_pattern": "kirana",
        },
        {
            "full_name": "Kavitha Murugan",
            "mobile_number": "9443077889",
            "email": "kavitha@saheli.demo",
            "preferred_language": "ta",
            "business_name": "Kavitha Homemade Snacks & Catering",
            "business_category": "Food & Catering",
            "business_location": "Madurai, Tamil Nadu",
            "monthly_target_income": 38000.0,
            "tx_pattern": "snacks",
        },
    ]

    for idx, spec in enumerate(users_spec):
        user = User(
            full_name=spec["full_name"],
            mobile_number=spec["mobile_number"],
            email=spec["email"],
            hashed_password=demo_password_hash,
            preferred_language=spec["preferred_language"],
            is_active=True,
        )
        db.add(user)
        db.flush()

        profile = UserProfile(
            user_id=user.id,
            business_name=spec["business_name"],
            business_category=spec["business_category"],
            business_location=spec["business_location"],
            monthly_target_income=spec["monthly_target_income"],
            upi_consent_enabled=True,
            onboarding_completed=True,
        )
        db.add(profile)

        # Build current month + prior 3 months transactions
        tx_rows = _build_demo_transactions(user.id, spec["tx_pattern"], now, idx)
        for tx in tx_rows:
            db.add(tx)
        db.flush()

        # Link fraud alerts to flagged transactions
        flagged_txs = [t for t in tx_rows if t.is_flagged]
        for ftx in flagged_txs:
            if ftx.amount >= 20000:
                reason = (
                    f"Amount ₹{ftx.amount:,.0f} is significantly higher than your usual "
                    f"expense pattern (~₹1,500–₹4,500 per transaction)."
                )
                action = (
                    "Verify the recipient merchant before initiating any further payment. "
                    "Never share your UPI PIN or OTP. If unrecognized, report immediately."
                )
            else:
                reason = (
                    f"Multiple quick-succession transactions detected with '{ftx.merchant_or_party or 'Unknown Party'}' "
                    "within a short window."
                )
                action = (
                    "Confirm whether you authorized duplicate charges. If unintentional, "
                    "raise a grievance ticket with the transaction reference."
                )
            db.add(
                FraudAlert(
                    user_id=user.id,
                    transaction_id=ftx.id,
                    risk_level=ftx.risk_level,
                    reason=reason,
                    recommended_action=action,
                    status="Open",
                    user_reported=False,
                )
            )

        # Savings goals
        db.add_all(
            [
                SavingsGoal(
                    user_id=user.id,
                    title="Emergency Shop Buffer (3 Months)",
                    target_amount=30000.0,
                    current_amount=14500.0,
                    frequency="monthly",
                    target_date=(now + timedelta(days=120)).date(),
                    status="Active",
                    notes="Set aside ₹5,000 monthly from net business surplus.",
                ),
                SavingsGoal(
                    user_id=user.id,
                    title="New Equipment / Festive Stock Upgrade",
                    target_amount=15000.0,
                    current_amount=8200.0,
                    frequency="weekly",
                    target_date=(now + timedelta(days=60)).date(),
                    status="Active",
                    notes="Target ₹1,250 weekly from weekend sales.",
                ),
            ]
        )

        # Sample complaint
        db.add(
            Complaint(
                user_id=user.id,
                ticket_number=f"SHL-{user.id}026-101",
                category="Suspicious UPI Debit",
                transaction_ref=flagged_txs[0].transaction_ref if flagged_txs else f"UPI{user.id}9901",
                description="Received an unfamiliar payment request alert and noticed a high-value debit entry in my demo log. Requesting review guidance.",
                attachment_name="receipt_screenshot_demo.png",
                status="Under Review",
                resolution_notes="Simulated support team acknowledged receipt and shared UPI safety checklist.",
            )
        )

        # Notifications
        db.add_all(
            [
                Notification(
                    user_id=user.id,
                    title="High-Value Transaction Alert",
                    message="A ₹25,000 synthetic transaction was flagged for your review in Security & Fraud Alerts.",
                    type="alert",
                    is_read=False,
                    action_url="/fraud-alerts",
                ),
                Notification(
                    user_id=user.id,
                    title="Electricity Bill Reminder",
                    message="Shop electricity bill of ₹1,450 is marked pending for this cycle.",
                    type="reminder",
                    is_read=False,
                    action_url="/transactions",
                ),
                Notification(
                    user_id=user.id,
                    title="Monthly Savings Milestone",
                    message="You are nearly halfway to your Emergency Shop Buffer goal!",
                    type="info",
                    is_read=True,
                    action_url="/savings",
                ),
            ]
        )

        # Initial financial summary snapshot
        cur_inc = sum(t.amount for t in tx_rows if t.type == "income" and t.transaction_date.month == now.month and t.transaction_date.year == now.year)
        cur_exp = sum(t.amount for t in tx_rows if t.type == "expense" and t.transaction_date.month == now.month and t.transaction_date.year == now.year)
        db.add(
            FinancialSummary(
                user_id=user.id,
                period_type="monthly",
                period_label=now.strftime("%Y-%m"),
                total_income=round(cur_inc, 2),
                total_expense=round(cur_exp, 2),
                net_savings=round(cur_inc - cur_exp, 2),
                top_category="Inventory",
            )
        )

        # Welcome chat message
        db.add(
            ChatHistory(
                user_id=user.id,
                role="assistant",
                message="Namaste! I am Paytm Saheli, your multilingual business finance assistant. Ask me about your monthly spending, profit, savings targets, or security alerts anytime.",
                language=spec["preferred_language"],
                intent="greeting",
                source_type="rule_based",
            )
        )

    db.commit()


def _build_demo_transactions(user_id: int, pattern: str, now: datetime, offset: int) -> list[Transaction]:
    """Create realistic current-month and 3-month historical transactions."""
    base_items = {
        "boutique": [
            ("income", 8500, "Sales", "Bridal blouse stitching orders", "Walk-in Customers", "UPI", 1),
            ("income", 12400, "Sales", "Festive kurti & alteration batch", "Boutique POS", "UPI", 3),
            ("income", 9800, "Sales", "Custom saree fall & pico orders", "Local Clients", "UPI", 6),
            ("income", 11200, "Sales", "Designer suit tailoring settlement", "Meera & Group", "Bank Transfer", 10),
            ("expense", 4800, "Inventory", "Silk lining, threads and lace rolls", "Charminar Wholesale", "UPI", 2),
            ("expense", 3200, "Inventory", "Cotton fabric & embroidery beads", "Lakshmi Textiles", "UPI", 5),
            ("expense", 4500, "Rent", "Boutique shop monthly rent", "Sri Sai Complex", "Bank Transfer", 4),
            ("expense", 1450, "Electricity", "Shop electricity bill (Pending)", "TSSPDCL", "UPI", 2, True, "Pending"),
            ("expense", 950, "Transportation", "Auto & fabric pickup travel", "Local Auto", "Cash", 7),
            ("expense", 850, "Marketing", "WhatsApp catalog flyers & cards", "PrintPoint", "UPI", 8),
            ("expense", 650, "Food", "Tea & snacks for tailoring helpers", "Chai Corner", "UPI", 9),
        ],
        "handloom": [
            ("income", 16500, "Sales", "Mangalagiri cotton saree weekend sale", "Retail Buyers", "UPI", 1),
            ("income", 14200, "Sales", "Pochampally dress material bundle", "Online Orders", "UPI", 4),
            ("income", 18900, "Sales", "Festive bulk gifting saree order", "Sravani Events", "Bank Transfer", 8),
            ("expense", 9200, "Inventory", "Weaver loom batch procurement", "Handloom Co-op", "Bank Transfer", 2),
            ("expense", 5000, "Rent", "Showroom counter monthly rent", "Besant Road Complex", "UPI", 3),
            ("expense", 1450, "Electricity", "Showroom lighting bill (Pending)", "APCPDCL", "UPI", 2, True, "Pending"),
            ("expense", 1600, "Transportation", "Parcel courier & bus freight", "APSRTC Cargo", "UPI", 6),
            ("expense", 1200, "Marketing", "Exhibition stall banner & tags", "Vijaya Prints", "UPI", 9),
        ],
        "kirana": [
            ("income", 11500, "Sales", "Daily grocery & dairy counter sales", "QR Soundbox", "UPI", 1),
            ("income", 13800, "Sales", "Monthly ration packs for neighbors", "Regular Households", "UPI", 3),
            ("income", 14900, "Sales", "Weekend dry fruits & oil sales", "QR Soundbox", "UPI", 6),
            ("income", 8900, "Sales", "Festival sweets & flour counter", "Walk-in Buyers", "Cash", 9),
            ("expense", 8400, "Inventory", "Rice, pulses & cooking oil restock", "Mandi Wholesale", "UPI", 2),
            ("expense", 4200, "Rent", "Kirana shop monthly rent", "Sharma Estates", "Bank Transfer", 4),
            ("expense", 1450, "Electricity", "Freezer & shop electricity bill (Pending)", "JVVNL", "UPI", 2, True, "Pending"),
            ("expense", 1100, "Transportation", "Loading e-rickshaw delivery", "Raju Transport", "Cash", 5),
            ("expense", 750, "Food", "Shop tea & tiffin expenses", "Local Tea Stall", "Cash", 7),
        ],
        "snacks": [
            ("income", 9400, "Sales", "Murukku & laddoo bulk tiffin order", "Office Catering", "UPI", 1),
            ("income", 11200, "Sales", "Evening filter coffee & snack packs", "QR Counter", "UPI", 4),
            ("income", 12600, "Sales", "Family function sweet box order", "Meenakshi Family", "UPI", 7),
            ("expense", 5400, "Inventory", "Besan, ghee, groundnut & packing boxes", "Madurai Wholesale", "UPI", 2),
            ("expense", 3500, "Rent", "Kitchen & counter space rent", "Kaveri Plaza", "UPI", 3),
            ("expense", 1450, "Electricity", "Mixer & fridge power bill (Pending)", "TANGEDCO", "UPI", 2, True, "Pending"),
            ("expense", 1200, "Transportation", "Delivery scooter fuel & boxes", "Fuel Station", "UPI", 5),
            ("expense", 900, "Marketing", "Festival menu stickers & labels", "Madurai Print", "UPI", 8),
        ],
    }

    rows: list[Transaction] = []
    items = base_items.get(pattern, base_items["boutique"])

    # Current month items (ensuring day stays within current month!)
    month_start = now.replace(day=1, hour=10, minute=15, second=0, microsecond=0)
    for idx, entry in enumerate(items):
        t_type, amt, cat, desc, party, method, day_offset = entry[:7]
        is_bill = entry[7] if len(entry) > 7 else False
        b_status = entry[8] if len(entry) > 8 else "Paid"

        # Keep date <= now so current-month filtering always catches it
        days_ago = min(day_offset, max(now.day - 1, 0))
        tx_date = now - timedelta(days=days_ago, hours=(idx % 6))
        if tx_date < month_start:
            tx_date = month_start + timedelta(hours=idx + 1)

        rows.append(
            Transaction(
                user_id=user_id,
                type=t_type,
                amount=float(amt),
                category=cat,
                description=desc,
                merchant_or_party=party,
                transaction_ref=f"TXN{user_id}{now.strftime('%m')}{100 + idx}",
                payment_method=method,
                transaction_date=tx_date,
                is_flagged=False,
                risk_level="Low",
                is_recurring_bill=is_bill,
                bill_status=b_status,
            )
        )

    # Synthetic Anomalous Transactions in current month for Fraud Demo
    anomaly_date_1 = max(month_start + timedelta(hours=4), now - timedelta(days=1))
    rows.append(
        Transaction(
            user_id=user_id,
            type="expense",
            amount=25000.0,
            category="Other",
            description="Unrecognized wholesale transfer - Urgent Vendor",
            merchant_or_party="Unknown Vendor 99X",
            transaction_ref=f"TXN{user_id}ANOM01",
            payment_method="UPI",
            transaction_date=anomaly_date_1,
            is_flagged=True,
            risk_level="High",
            is_recurring_bill=False,
            bill_status="Paid",
        )
    )
    anomaly_date_2 = max(month_start + timedelta(hours=6), now - timedelta(hours=5))
    rows.append(
        Transaction(
            user_id=user_id,
            type="expense",
            amount=3800.0,
            category="Inventory",
            description="Repeated quick debit - QuickMart Supply",
            merchant_or_party="QuickMart Supply",
            transaction_ref=f"TXN{user_id}ANOM02",
            payment_method="UPI",
            transaction_date=anomaly_date_2,
            is_flagged=True,
            risk_level="Medium",
            is_recurring_bill=False,
            bill_status="Paid",
        )
    )
    rows.append(
        Transaction(
            user_id=user_id,
            type="expense",
            amount=3800.0,
            category="Inventory",
            description="Repeated quick debit - QuickMart Supply (Duplicate)",
            merchant_or_party="QuickMart Supply",
            transaction_ref=f"TXN{user_id}ANOM03",
            payment_method="UPI",
            transaction_date=anomaly_date_2 + timedelta(minutes=3),
            is_flagged=True,
            risk_level="Medium",
            is_recurring_bill=False,
            bill_status="Paid",
        )
    )

    # Prior 3 months historical entries for realistic trend charts & credit readiness
    for m_back in (1, 2, 3):
        ref_date = (now.replace(day=15) - timedelta(days=30 * m_back))
        inc_scale = 1.0 - (0.04 * m_back) + (0.02 * offset)
        exp_scale = 1.0 - (0.03 * m_back)
        rows.extend(
            [
                Transaction(
                    user_id=user_id,
                    type="income",
                    amount=round(22000 * inc_scale, 2),
                    category="Sales",
                    description=f"First half monthly sales ({ref_date.strftime('%b')})",
                    merchant_or_party="Retail Customers",
                    transaction_ref=f"HIST{user_id}M{m_back}I1",
                    payment_method="UPI",
                    transaction_date=ref_date.replace(day=10),
                ),
                Transaction(
                    user_id=user_id,
                    type="income",
                    amount=round(19500 * inc_scale, 2),
                    category="Sales",
                    description=f"Second half monthly sales ({ref_date.strftime('%b')})",
                    merchant_or_party="Regular Orders",
                    transaction_ref=f"HIST{user_id}M{m_back}I2",
                    payment_method="UPI",
                    transaction_date=ref_date.replace(day=22),
                ),
                Transaction(
                    user_id=user_id,
                    type="expense",
                    amount=round(14500 * exp_scale, 2),
                    category="Inventory",
                    description=f"Monthly stock & material purchase ({ref_date.strftime('%b')})",
                    merchant_or_party="Wholesale Supplier",
                    transaction_ref=f"HIST{user_id}M{m_back}E1",
                    payment_method="UPI",
                    transaction_date=ref_date.replace(day=8),
                ),
                Transaction(
                    user_id=user_id,
                    type="expense",
                    amount=4500.0,
                    category="Rent",
                    description=f"Monthly workspace rent ({ref_date.strftime('%b')})",
                    merchant_or_party="Shop Landlord",
                    transaction_ref=f"HIST{user_id}M{m_back}E2",
                    payment_method="Bank Transfer",
                    transaction_date=ref_date.replace(day=5),
                ),
                Transaction(
                    user_id=user_id,
                    type="expense",
                    amount=1350.0,
                    category="Electricity",
                    description=f"Electricity utility bill ({ref_date.strftime('%b')})",
                    merchant_or_party="State Power Board",
                    transaction_ref=f"HIST{user_id}M{m_back}E3",
                    payment_method="UPI",
                    transaction_date=ref_date.replace(day=14),
                ),
                Transaction(
                    user_id=user_id,
                    type="expense",
                    amount=1800.0,
                    category="Transportation",
                    description=f"Logistics & transport ({ref_date.strftime('%b')})",
                    merchant_or_party="Local Transport",
                    transaction_ref=f"HIST{user_id}M{m_back}E4",
                    payment_method="Cash",
                    transaction_date=ref_date.replace(day=18),
                ),
            ]
        )

    return rows
