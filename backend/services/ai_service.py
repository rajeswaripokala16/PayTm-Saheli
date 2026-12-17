from collections import defaultdict
from datetime import datetime, timezone
import json
from typing import Any
import httpx
from sqlalchemy.orm import Session

from core.config import get_settings
from models.models import ChatHistory, FraudAlert, InsuranceProduct, Transaction, User
from services.credit_service import compute_credit_readiness
from services.savings_service import compute_savings_recommendation
from utils.localization import AI_DISCLAIMERS, LANGUAGE_NAMES, normalize_lang


def detect_intent(message: str) -> str:
    """Detect user intent across English, Telugu, Hindi, and Tamil phrases."""
    text = message.lower().strip()

    if any(k in text for k in ("highest", "top expense", "biggest", "most spend", "ఎక్కువ ఖర్చు", "अधिक खर्च", "सबसे ज्यादा", "அதிக செலவு")):
        return "highest_expenses"
    if any(k in text for k in ("spend", "expense", "spent", "ఖర్చు", "खर्च", "செலவு")):
        return "monthly_spend"
    if any(k in text for k in ("profit", "income", "earn", "margin", "లాభం", "ఆదాయం", "लाभ", "कमाई", "मुनाफा", "லாபம்", "வருமானம்")):
        return "profit_summary"
    if any(k in text for k in ("save", "saving", "goal", "budget", "ఆదా", "పొదుపు", "बचत", "சேமிப்பு")):
        return "savings_advice"
    if any(k in text for k in ("recent", "transaction", "history", "explain", "లావాదేవీ", "लेनदेन", "பரிவர்த்தனை")):
        return "recent_transactions"
    if any(k in text for k in ("loan", "credit", "mudra", "borrow", "రుణం", "लोन", "ऋण", "கடன்")):
        return "credit_readiness"
    if any(k in text for k in ("insurance", "policy", "health", "shop cover", "బీమా", "बीमा", "காப்பீடு")):
        return "insurance_info"
    if any(k in text for k in ("fraud", "scam", "alert", "suspicious", "safe", "మోసం", "హెచ్చరిక", "धोखाधड़ी", "अलर्ट", "மோசடி", "எச்சரிக்கை")):
        return "fraud_alerts"
    return "general_summary"


def gather_user_facts(db: Session, user: User, lang: str) -> dict[str, Any]:
    """Retrieve and compute exact verified facts from ONLY this user's DB records."""
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    all_txs = (
        db.query(Transaction)
        .filter(Transaction.user_id == user.id)
        .order_by(Transaction.transaction_date.desc())
        .all()
    )
    cur_month_txs = [
        t
        for t in all_txs
        if t.transaction_date.year == now.year and t.transaction_date.month == now.month
    ]

    month_income = round(sum(t.amount for t in cur_month_txs if t.type == "income"), 2)
    month_expense = round(sum(t.amount for t in cur_month_txs if t.type == "expense"), 2)
    month_profit = round(month_income - month_expense, 2)

    cat_totals: dict[str, float] = defaultdict(float)
    for t in cur_month_txs:
        if t.type == "expense":
            cat_totals[t.category] += t.amount

    top_categories = [
        {"category": k, "amount": round(v, 2)}
        for k, v in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)[:4]
    ]

    top_expenses = [
        {
            "description": t.description,
            "category": t.category,
            "amount": t.amount,
            "date": t.transaction_date.strftime("%d %b"),
            "flagged": t.is_flagged,
        }
        for t in sorted(
            [x for x in cur_month_txs if x.type == "expense"],
            key=lambda x: x.amount,
            reverse=True,
        )[:4]
    ]

    recent_txs = [
        {
            "type": t.type,
            "amount": t.amount,
            "category": t.category,
            "description": t.description,
            "date": t.transaction_date.strftime("%d %b"),
            "flagged": t.is_flagged,
        }
        for t in all_txs[:5]
    ]

    open_alerts = (
        db.query(FraudAlert)
        .filter(FraudAlert.user_id == user.id, FraudAlert.status.in_(["Open", "Reported"]))
        .all()
    )
    savings_rec = compute_savings_recommendation(db, user.id, lang=lang)
    credit_info = compute_credit_readiness(db, user.id, lang=lang)
    insurance_count = db.query(InsuranceProduct).count()

    return {
        "user_name": user.full_name,
        "business_name": user.profile.business_name if user.profile else "Your Business",
        "business_category": user.profile.business_category if user.profile else "Small Business",
        "month_label": now.strftime("%B %Y"),
        "monthly_income_inr": month_income,
        "monthly_expenses_inr": month_expense,
        "monthly_net_cashflow_inr": month_profit,
        "top_expense_categories": top_categories,
        "highest_single_expenses": top_expenses,
        "recent_transactions": recent_txs,
        "open_fraud_alerts_count": len(open_alerts),
        "open_fraud_alerts": [
            {"risk_level": a.risk_level, "reason": a.reason} for a in open_alerts[:3]
        ],
        "suggested_monthly_savings_inr": savings_rec["suggested_monthly_target"],
        "suggested_weekly_savings_inr": savings_rec["suggested_weekly_target"],
        "credit_readiness_indicator": credit_info["readiness_indicator"],
        "credit_readiness_tier": credit_info["readiness_tier"],
        "sample_insurance_categories_count": insurance_count,
    }


async def _call_gemini(
    question: str,
    intent: str,
    lang: str,
    facts: dict[str, Any],
) -> str | None:
    """Call Google Gemini API with strict grounding in user's verified DB facts."""
    settings = get_settings()
    if not settings.gemini_configured:
        return None

    target_language = LANGUAGE_NAMES.get(lang, "English")
    system_instruction = (
        "You are Paytm Saheli, a warm, simple, trustworthy multilingual financial assistant "
        "for Indian women entrepreneurs.\n"
        f"Respond ONLY in {target_language} using simple, clear everyday words.\n"
        "STRICT RULES:\n"
        "1. Use ONLY the exact numbers provided in VERIFIED_DATABASE_FACTS JSON below. Never invent transactions or balances.\n"
        "2. Clearly separate verified database figures from AI educational suggestions/estimates.\n"
        "3. Never guarantee loan approval, never promise investment returns, and state that this is educational guidance, not certified financial advice.\n"
        "4. Keep the answer concise (4-7 short bullet points or 2 short paragraphs) so it can be read aloud comfortably."
    )

    prompt = (
        f"DETECTED_INTENT: {intent}\n"
        f"VERIFIED_DATABASE_FACTS:\n{json.dumps(facts, ensure_ascii=False, indent=2)}\n\n"
        f"USER_QUESTION: {question}"
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    )
    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.3, "maxOutputTokens": 450},
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            parts = candidates[0].get("content", {}).get("parts") or []
            text = "".join(p.get("text", "") for p in parts).strip()
            return text or None
    except Exception:
        return None


def _rule_based_reply(intent: str, lang: str, facts: dict[str, Any]) -> str:
    """Generate a deterministic, localized response grounded in verified DB facts."""
    inc = facts["monthly_income_inr"]
    exp = facts["monthly_expenses_inr"]
    net = facts["monthly_net_cashflow_inr"]
    biz = facts["business_name"]
    month = facts["month_label"]
    sav_m = facts["suggested_monthly_savings_inr"]
    sav_w = facts["suggested_weekly_savings_inr"]
    top_cats = facts["top_expense_categories"]
    top_cat_str = ", ".join(f"{c['category']} (₹{c['amount']:,.0f})" for c in top_cats[:3]) or "None recorded"
    high_exps = facts["highest_single_expenses"]
    high_str = "; ".join(f"{e['description']}: ₹{e['amount']:,.0f}" for e in high_exps[:3]) or "No expenses yet"
    recent_str = "; ".join(
        f"{r['type'].upper()} ₹{r['amount']:,.0f} ({r['category']} - {r['description']})"
        for r in facts["recent_transactions"][:3]
    ) or "No transactions recorded yet"
    alerts_cnt = facts["open_fraud_alerts_count"]
    cr_idx = facts["credit_readiness_indicator"]
    cr_tier = facts["credit_readiness_tier"]

    if lang == "te":
        templates = {
            "monthly_spend": (
                f"📊 డేటాబేస్ వాస్తవాలు ({month} - {biz}):\n"
                f"• ఈ నెల మీ మొత్తం ఖర్చు: ₹{exp:,.0f}\n"
                f"• ప్రధాన ఖర్చు వర్గాలు: {top_cat_str}\n"
                f"• ఈ నెల ఆదాయం: ₹{inc:,.0f}\n\n"
                f"💡 AI సూచన (అంచనా): మీ వ్యాపార ఖర్చులను ప్రతి వారం తనిఖీ చేయడం వల్ల అనవసర ఖర్చులను 10–15% తగ్గించవచ్చు."
            ),
            "profit_summary": (
                f"📊 డేటాబేస్ వాస్తవాలు ({month} - {biz}):\n"
                f"• మొత్తం ఆదాయం: ₹{inc:,.0f}\n"
                f"• మొత్తం ఖర్చులు: ₹{exp:,.0f}\n"
                f"• నికర నగదు మిగులు (లాభం అంచనా): ₹{net:,.0f}\n\n"
                f"💡 సూచన: ఫ్లాగ్ చేసిన అసాధారణ ఖర్చులు ఉంటే వాటిని తనిఖీ చేస్తే నిజమైన వ్యాపార లాభం మరింత స్పష్టంగా తెలుస్తుంది."
            ),
            "savings_advice": (
                f"📊 మీ ప్రస్తుత గణాంకాలు:\n"
                f"• ఈ నెల ఆదాయం: ₹{inc:,.0f} | ఖర్చులు: ₹{exp:,.0f}\n\n"
                f"💡 AI పొదుపు అంచనా: నెలకు ₹{sav_m:,.0f} (వారానికి ₹{sav_w:,.0f}) పక్కన పెట్టడం సురక్షితమైన లక్ష్యం. "
                f"దీనిని 'Savings Planner' లో లక్ష్యంగా జోడించండి. (గమనిక: ఇది ప్రణాళిక మాత్రమే, ఆటోమేటిక్ బదిలీ కాదు.)"
            ),
            "highest_expenses": (
                f"📊 ఈ నెల అత్యధిక ఖర్చులు (డేటాబేస్ నుండి):\n"
                f"• టాప్ ఖర్చులు: {high_str}\n"
                f"• వర్గాల వారీగా: {top_cat_str}\n\n"
                f"💡 భద్రతా సూచన: ₹20,000 పైగా ఉన్న అనుమానాస్పద ఖర్చు ఉంటే Security & Fraud Alerts లో తనిఖీ చేయండి."
            ),
            "recent_transactions": (
                f"📊 ఇటీవలి లావాదేవీలు (డేటాబేస్ నుండి):\n"
                f"• {recent_str}\n"
                f"• తెరిచిన భద్రతా హెచ్చరికలు: {alerts_cnt}\n\n"
                f"💡 ప్రతిరోజూ UPI రసీదులను నమోదు చేయడం వల్ల వ్యాపార లెక్కలు సులభమవుతాయి."
            ),
            "credit_readiness": (
                f"📊 విద్యాపరమైన క్రెడిట్ సంసిద్ధత సూచిక (డెమో డేటా):\n"
                f"• ప్రస్తుత స్థాయి: {cr_tier} ({cr_idx}/100)\n"
                f"• ఈ నెల ఆదాయం: ₹{inc:,.0f} | ఖర్చులు: ₹{exp:,.0f}\n\n"
                f"💡 రుణ సంసిద్ధత కోసం: 3–6 నెలల డిజిటల్ UPI రికార్డులు, Udyam MSME నమోదు మరియు వ్యక్తిగత-వ్యాపార ఖాతాలను వేరుగా ఉంచడం సహాయపడుతుంది. "
                f"(గమనిక: Paytm Saheli రుణాలను ఆమోదించదు లేదా హామీ ఇవ్వదు.)"
            ),
            "insurance_info": (
                f"🛡️ వ్యాపార & ఆరోగ్య బీమా అవగాహన:\n"
                f"• చిన్న వ్యాపార మహిళలకు ఆరోగ్య బీమా, దుకాణ స్టాక్ బీమా, వ్యక్తిగత ప్రమాద బీమా మరియు పరికరాల రక్షణ ముఖ్యమైనవి.\n"
                f"• Insurance Discovery పేజీలో {facts['sample_insurance_categories_count']} నమూనా ప్లాన్లను చూడవచ్చు.\n\n"
                f"💡 కొనుగోలు ముందు వెయిటింగ్ పీరియడ్, మినహాయింపులు మరియు IRDAI నమోదైన బీమా సంస్థ వివరాలను తప్పక అడగండి."
            ),
            "fraud_alerts": (
                f"🔐 భద్రతా స్థితి (డేటాబేస్ నుండి):\n"
                f"• ప్రస్తుతం {alerts_cnt} తెరిచిన హెచ్చరిక(లు) ఉన్నాయి.\n\n"
                f"💡 UPI PIN లేదా OTP ఎవరితోనూ పంచుకోవద్దు. తెలియని చెల్లింపు కనిపిస్తే Security Center లేదా Grievance Center లో వెంటనే నివేదించండి."
            ),
            "general_summary": (
                f"నమస్తే {facts['user_name']}! {biz} ({month}) సారాంశం:\n"
                f"• ఆదాయం: ₹{inc:,.0f} | ఖర్చులు: ₹{exp:,.0f} | నికర మిగులు: ₹{net:,.0f}\n"
                f"• తెరిచిన భద్రతా హెచ్చరికలు: {alerts_cnt}\n\n"
                f"💡 మీరు ఖర్చులు, లాభం, పొదుపు లక్ష్యాలు, రుణ సంసిద్ధత లేదా బీమా గురించి నన్ను అడగవచ్చు."
            ),
        }
        return templates.get(intent, templates["general_summary"])

    if lang == "hi":
        templates = {
            "monthly_spend": (
                f"📊 डेटाबेस तथ्य ({month} - {biz}):\n"
                f"• इस महीने आपका कुल खर्च: ₹{exp:,.0f}\n"
                f"• मुख्य खर्च श्रेणियां: {top_cat_str}\n"
                f"• इस महीने की आय: ₹{inc:,.0f}\n\n"
                f"💡 AI सुझाव (अनुमान): हर सप्ताह छोटे खर्चों की समीक्षा करने से 10–15% अनावश्यक खर्च कम किया जा सकता है।"
            ),
            "profit_summary": (
                f"📊 डेटाबेस तथ्य ({month} - {biz}):\n"
                f"• कुल आय: ₹{inc:,.0f}\n"
                f"• कुल खर्च: ₹{exp:,.0f}\n"
                f"• शुद्ध नकद अधिशेष: ₹{net:,.0f}\n\n"
                f"💡 सुझाव: यदि कोई बड़ी अनजान या फ्लैग की गई प्रविष्टि है, तो उसे जांचने से व्यवसाय का असली मुनाफा स्पष्ट दिखता है।"
            ),
            "savings_advice": (
                f"📊 आपके दर्ज आंकड़े:\n"
                f"• मासिक आय: ₹{inc:,.0f} | खर्च: ₹{exp:,.0f}\n\n"
                f"💡 AI बचत अनुमान: हर महीने ₹{sav_m:,.0f} (₹{sav_w:,.0f}/सप्ताह) अलग रखना व्यावहारिक लक्ष्य है। "
                f"इसे 'Savings Planner' में जोड़ें। (नोट: यह केवल योजना मार्गदर्शन है, कोई वास्तविक धन हस्तांतरण नहीं।)"
            ),
            "highest_expenses": (
                f"📊 इस महीने के सबसे बड़े खर्च (डेटाबेस से):\n"
                f"• शीर्ष खर्च: {high_str}\n"
                f"• श्रेणी अनुसार: {top_cat_str}\n\n"
                f"💡 सुरक्षा टिप: यदि कोई असामान्य बड़ा लेनदेन आपकी जानकारी में नहीं है, तो Security & Fraud Alerts में जांच करें।"
            ),
            "recent_transactions": (
                f"📊 हाल के लेनदेन (डेटाबेस से):\n"
                f"• {recent_str}\n"
                f"• खुले सुरक्षा अलर्ट: {alerts_cnt}\n\n"
                f"💡 रोज़ाना बिक्री और खरीद दर्ज करने से क्रेडिट तैयारी मजबूत होती है।"
            ),
            "credit_readiness": (
                f"📊 शैक्षिक क्रेडिट तैयारी संकेतक (डेमो डेटा):\n"
                f"• वर्तमान स्तर: {cr_tier} ({cr_idx}/100)\n"
                f"• मासिक आय: ₹{inc:,.0f} | खर्च: ₹{exp:,.0f}\n\n"
                f"💡 ऋण तैयारी के लिए: 3–6 महीने के डिजिटल UPI रिकॉर्ड, उद्यम (Udyam) MSME पंजीकरण और व्यवसाय-व्यक्तिगत खातों को अलग रखना उपयोगी है। "
                f"(नोट: Paytm Saheli ऋण स्वीकृत नहीं करता और न ही गारंटी देता है।)"
            ),
            "insurance_info": (
                f"🛡️ व्यवसाय और स्वास्थ्य बीमा जानकारी:\n"
                f"• महिला उद्यमियों के लिए स्वास्थ्य बीमा, दुकान स्टॉक बीमा, व्यक्तिगत दुर्घटना और उपकरण सुरक्षा उपयोगी श्रेणियां हैं।\n"
                f"• Insurance Discovery पेज पर {facts['sample_insurance_categories_count']} नमूना योजनाएं देखें।\n\n"
                f"💡 पॉलिसी लेने से पहले प्रतीक्षा अवधि, अपवाद और IRDAI-पंजीकृत बीमा कंपनी के बारे में जरूर पूछें।"
            ),
            "fraud_alerts": (
                f"🔐 सुरक्षा स्थिति (डेटाबेस से):\n"
                f"• वर्तमान में {alerts_cnt} सक्रिय सुरक्षा अलर्ट हैं।\n\n"
                f"💡 कभी भी UPI PIN या OTP साझा न करें। किसी अनजान भुगतान पर Grievance Center में शिकायत दर्ज करें।"
            ),
            "general_summary": (
                f"नमस्ते {facts['user_name']}! {biz} ({month}) का सारांश:\n"
                f"• आय: ₹{inc:,.0f} | खर्च: ₹{exp:,.0f} | शुद्ध बचत: ₹{net:,.0f}\n"
                f"• सक्रिय सुरक्षा अलर्ट: {alerts_cnt}\n\n"
                f"💡 आप मुझसे इस महीने के खर्च, मुनाफा, बचत लक्ष्य, लोन तैयारी या बीमा के बारे में पूछ सकती हैं।"
            ),
        }
        return templates.get(intent, templates["general_summary"])

    if lang == "ta":
        templates = {
            "monthly_spend": (
                f"📊 தரவுத்தள விவரங்கள் ({month} - {biz}):\n"
                f"• இந்த மாத மொத்த செலவு: ₹{exp:,.0f}\n"
                f"• முக்கிய செலவு பிரிவுகள்: {top_cat_str}\n"
                f"• இந்த மாத வருமானம்: ₹{inc:,.0f}\n\n"
                f"💡 AI ஆலோசனை (மதிப்பீடு): வாரந்தோறும் செலவுகளை சரிபார்ப்பதன் மூலம் தேவையற்ற செலவுகளை 10–15% குறைக்கலாம்."
            ),
            "profit_summary": (
                f"📊 தரவுத்தள விவரங்கள் ({month} - {biz}):\n"
                f"• மொத்த வருமானம்: ₹{inc:,.0f}\n"
                f"• மொத்த செலவு: ₹{exp:,.0f}\n"
                f"• நிகர பண இருப்பு: ₹{net:,.0f}\n\n"
                f"💡 குறிப்பு: எச்சரிக்கை குறியிடப்பட்ட பரிவர்த்தனைகளை சரிபார்த்தால் உண்மையான வணிக லாபம் தெளிவாகத் தெரியும்."
            ),
            "savings_advice": (
                f"📊 உங்கள் பதிவு செய்யப்பட்ட விவரங்கள்:\n"
                f"• மாத வருமானம்: ₹{inc:,.0f} | செலவு: ₹{exp:,.0f}\n\n"
                f"💡 AI சேமிப்பு மதிப்பீடு: மாதம் ₹{sav_m:,.0f} (வாரம் ₹{sav_w:,.0f}) சேமிப்பது சாத்தியமான இலக்காகும். "
                f"இதை 'Savings Planner' பக்கத்தில் சேர்க்கவும். (இது திட்டமிடல் மட்டுமே; தானியங்கி பணப் பரிமாற்றம் இல்லை.)"
            ),
            "highest_expenses": (
                f"📊 இந்த மாத அதிக செலவுகள் (தரவுத்தளத்திலிருந்து):\n"
                f"• பெரிய செலவுகள்: {high_str}\n"
                f"• பிரிவு வாரியாக: {top_cat_str}\n\n"
                f"💡 பாதுகாப்பு குறிப்பு: தெரியாத பெரிய செலவு இருந்தால் Security & Fraud Alerts பக்கத்தில் உடனே சரிபார்க்கவும்."
            ),
            "recent_transactions": (
                f"📊 சமீபத்திய பரிவர்த்தனைகள் (தரவுத்தளத்திலிருந்து):\n"
                f"• {recent_str}\n"
                f"• திறந்த பாதுகாப்பு எச்சரிக்கைகள்: {alerts_cnt}\n\n"
                f"💡 தினசரி வரவு செலவை பதிவு செய்வது கடன் தயார்நிலையை மேம்படுத்தும்."
            ),
            "credit_readiness": (
                f"📊 கல்வி கடன் தயார்நிலை குறியீடு (டெமோ தரவு):\n"
                f"• தற்போதைய நிலை: {cr_tier} ({cr_idx}/100)\n"
                f"• மாத வருமானம்: ₹{inc:,.0f} | செலவு: ₹{exp:,.0f}\n\n"
                f"💡 கடன் தயார்நிலைக்கு: 3–6 மாத டிஜிட்டல் UPI பதிவுகள், Udyam MSME பதிவு மற்றும் தனிப்பட்ட/வணிக கணக்குகளை பிரித்து வைத்திருப்பது உதவும். "
                f"(Paytm Saheli கடன்களை அங்கீகரிக்காது அல்லது உத்தரவாதம் அளிக்காது.)"
            ),
            "insurance_info": (
                f"🛡️ வணிக & சுகாதார காப்பீட்டு விழிப்புணர்வு:\n"
                f"• சுகாதார காப்பீடு, கடை சரக்கு காப்பீடு, தனிநபர் விபத்து காப்பீடு மற்றும் கருவி பாதுகாப்பு ஆகியவை முக்கியமானவை.\n"
                f"• Insurance Discovery பக்கத்தில் {facts['sample_insurance_categories_count']} மாதிரி திட்டங்களை பார்க்கலாம்.\n\n"
                f"💡 வாங்கும் முன் காத்திருப்பு காலம், விலக்குகள் மற்றும் IRDAI அங்கீகரிக்கப்பட்ட நிறுவன விவரங்களை கேட்கவும்."
            ),
            "fraud_alerts": (
                f"🔐 பாதுகாப்பு நிலை (தரவுத்தளத்திலிருந்து):\n"
                f"• தற்போது {alerts_cnt} திறந்த எச்சரிக்கை(கள்) உள்ளன.\n\n"
                f"💡 UPI PIN அல்லது OTP-ஐ யாருடனும் பகிராதீர்கள். சந்தேகமான பரிவர்த்தனை இருந்தால் Grievance Center-ல் புகார் அளிக்கவும்."
            ),
            "general_summary": (
                f"வணக்கம் {facts['user_name']}! {biz} ({month}) சுருக்கம்:\n"
                f"• வருமானம்: ₹{inc:,.0f} | செலவு: ₹{exp:,.0f} | நிகர இருப்பு: ₹{net:,.0f}\n"
                f"• பாதுகாப்பு எச்சரிக்கைகள்: {alerts_cnt}\n\n"
                f"💡 செலவு, லாபம், சேமிப்பு, கடன் தயார்நிலை அல்லது காப்பீடு பற்றி என்னிடம் கேட்கலாம்."
            ),
        }
        return templates.get(intent, templates["general_summary"])

    # Default English
    templates = {
        "monthly_spend": (
            f"📊 Verified Database Figures ({month} — {biz}):\n"
            f"• Total recorded expenses this month: ₹{exp:,.0f}\n"
            f"• Top expense categories: {top_cat_str}\n"
            f"• Recorded income this month: ₹{inc:,.0f}\n\n"
            f"💡 AI Educational Guidance: Reviewing non-inventory expenses weekly can often free up 10–15% toward your emergency buffer."
        ),
        "profit_summary": (
            f"📊 Verified Database Figures ({month} — {biz}):\n"
            f"• Recorded Income: ₹{inc:,.0f}\n"
            f"• Recorded Expenses: ₹{exp:,.0f}\n"
            f"• Net Cash-Flow Surplus: ₹{net:,.0f}\n\n"
            f"💡 Note: Check if any flagged high-value or duplicate entries in Security Alerts belong to your regular operations to understand true profit."
        ),
        "savings_advice": (
            f"📊 Verified Cash Flow:\n"
            f"• This month's income: ₹{inc:,.0f} | Expenses: ₹{exp:,.0f}\n\n"
            f"💡 AI Savings Estimate: Setting aside ₹{sav_m:,.0f}/month (about ₹{sav_w:,.0f}/week) is a realistic target based on your recorded pattern. "
            f"You can track this in Savings Planner (no real money transfer is performed)."
        ),
        "highest_expenses": (
            f"📊 Highest Recorded Expenses This Month:\n"
            f"• Top items: {high_str}\n"
            f"• Top categories: {top_cat_str}\n\n"
            f"💡 Safety Tip: If any large debit looks unfamiliar, verify the merchant and review it in Security & Fraud Alerts."
        ),
        "recent_transactions": (
            f"📊 Recent Recorded Transactions:\n"
            f"• {recent_str}\n"
            f"• Open Security Alerts: {alerts_cnt}\n\n"
            f"💡 Recording every UPI and cash entry builds a clear financial history for your business."
        ),
        "credit_readiness": (
            f"📊 Educational Credit-Readiness Snapshot (Demo Data):\n"
            f"• Readiness Indicator: {cr_tier} ({cr_idx}/100) — educational estimate only, not an official credit score.\n"
            f"• Current Month Income: ₹{inc:,.0f} | Expenses: ₹{exp:,.0f}\n\n"
            f"💡 How to prepare for a regulated bank/NBFC loan: keep personal and shop UPI separate, maintain 3–6 months of consistent digital records, "
            f"and complete free Udyam MSME registration. Paytm Saheli does not approve or guarantee loans."
        ),
        "insurance_info": (
            f"🛡️ Business & Family Insurance Awareness:\n"
            f"• Key covers to understand for women entrepreneurs: Health Insurance, Shop/Stock Shield, Business Protection, Personal Accident, and Equipment/Asset Cover.\n"
            f"• You can explore {facts['sample_insurance_categories_count']} sample educational guides on the Insurance Discovery page.\n\n"
            f"💡 Always ask an IRDAI-authorized insurer about waiting periods, exclusions, and claim documents before buying."
        ),
        "fraud_alerts": (
            f"🔐 Security & Fraud Awareness Status:\n"
            f"• You currently have {alerts_cnt} open/reported security alert(s) in your account.\n\n"
            f"💡 Never share your UPI PIN, OTP, or click unknown KYC links. Use Security Alerts or Grievance Center to log any unrecognized transaction."
        ),
        "general_summary": (
            f"Namaste {facts['user_name']}! Here is your {month} snapshot for {biz}:\n"
            f"• Income: ₹{inc:,.0f} | Expenses: ₹{exp:,.0f} | Net Cash Flow: ₹{net:,.0f}\n"
            f"• Open Security Alerts: {alerts_cnt}\n\n"
            f"💡 Ask me about your monthly spending, profit, how to save ₹5,000/month, highest expenses, loan readiness, or insurance options."
        ),
    }
    return templates.get(intent, templates["general_summary"])


async def process_ai_chat(
    db: Session,
    user: User,
    message: str,
    requested_lang: str | None = None,
) -> dict[str, Any]:
    """Process conversational query using verified DB facts + Gemini or multilingual fallback."""
    lang = normalize_lang(requested_lang or user.preferred_language)
    intent = detect_intent(message)
    facts = gather_user_facts(db, user, lang)

    gemini_reply = await _call_gemini(message, intent, lang, facts)
    if gemini_reply:
        reply = gemini_reply
        source_type = "gemini"
    else:
        reply = _rule_based_reply(intent, lang, facts)
        source_type = "rule_based"

    # Persist user message + assistant reply
    user_msg = ChatHistory(
        user_id=user.id,
        role="user",
        message=message,
        language=lang,
        intent=intent,
        source_type="user",
    )
    assistant_msg = ChatHistory(
        user_id=user.id,
        role="assistant",
        message=reply,
        language=lang,
        intent=intent,
        source_type=source_type,
        context_summary=json.dumps(
            {
                "monthly_income": facts["monthly_income_inr"],
                "monthly_expenses": facts["monthly_expenses_inr"],
                "monthly_net": facts["monthly_net_cashflow_inr"],
            }
        ),
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {
        "reply": reply,
        "language": lang,
        "intent": intent,
        "source_type": source_type,
        "facts_used": {
            "month": facts["month_label"],
            "monthly_income_inr": facts["monthly_income_inr"],
            "monthly_expenses_inr": facts["monthly_expenses_inr"],
            "monthly_net_cashflow_inr": facts["monthly_net_cashflow_inr"],
            "open_fraud_alerts_count": facts["open_fraud_alerts_count"],
        },
        "disclaimer": AI_DISCLAIMERS[lang],
        "chat_id": assistant_msg.id,
    }
