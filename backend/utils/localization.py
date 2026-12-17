LANGUAGE_NAMES = {
    "en": "English",
    "te": "Telugu (తెలుగు)",
    "hi": "Hindi (हिन्दी)",
    "ta": "Tamil (தமிழ்)",
}

AI_DISCLAIMERS = {
    "en": "Educational guidance only based on your recorded demo data. Paytm Saheli does not provide certified financial advice, guarantee loan approval, or guarantee investment returns.",
    "te": "మీరు నమోదు చేసిన డెమో డేటా ఆధారంగా విద్యాపరమైన మార్గదర్శకత్వం మాత్రమే. Paytm Saheli సర్టిఫైడ్ ఆర్థిక సలహా ఇవ్వదు, రుణ ఆమోదం లేదా రాబడికి హామీ ఇవ్వదు.",
    "hi": "यह केवल आपके दर्ज डेमो डेटा पर आधारित शैक्षिक मार्गदर्शन है। Paytm Saheli प्रमाणित वित्तीय सलाह नहीं देता और न ही ऋण स्वीकृति या रिटर्न की गारंटी देता है।",
    "ta": "உங்கள் பதிவு செய்யப்பட்ட டெமோ தரவின் அடிப்படையில் கல்வி வழிகாட்டுதல் மட்டுமே. Paytm Saheli சான்றளிக்கப்பட்ட நிதி ஆலோசனை வழங்காது, கடன் ஒப்புதல் அல்லது வருமானத்திற்கு உத்தரவாதம் அளிக்காது.",
}

FRAUD_DISCLAIMERS = {
    "en": "Hackathon demonstration alert engine: flags unusual patterns for your awareness only. It does not block or reverse payments and does not detect all fraud.",
    "te": "హ్యాకథాన్ డెమో అలర్ట్ సిస్టమ్: మీ అవగాహన కోసం మాత్రమే అసాధారణ లావాదేవీలను సూచిస్తుంది. ఇది చెల్లింపులను ఆపదు లేదా వెనక్కి తీసుకోదు.",
    "hi": "हैकथॉन डेमो अलर्ट सिस्टम: केवल आपकी जागरूकता के लिए असामान्य पैटर्न दिखाता है। यह भुगतान को ब्लॉक या रिवर्स नहीं करता और सभी धोखाधड़ी का पता नहीं लगा सकता।",
    "ta": "ஹேக்கத்தான் டெமோ எச்சரிக்கை அமைப்பு: உங்கள் விழிப்புணர்வுக்காக மட்டுமே அசாதாரண பரிவர்த்தனைகளை காட்டுகிறது. இது பணத்தைத் தடுக்கவோ திரும்பப் பெறவோ செய்யாது.",
}

CREDIT_DISCLAIMER = {
    "en": "Educational readiness estimate based on synthetic/demo records only — NOT an official credit bureau score or lender decision. Paytm Saheli does not approve or disburse loans.",
    "te": "సింథటిక్/డెమో రికార్డుల ఆధారంగా విద్యాపరమైన అంచనా మాత్రమే — ఇది అధికారిక క్రెడిట్ స్కోరు లేదా బ్యాంకు నిర్ణయం కాదు. Paytm Saheli రుణాలను ఆమోదించదు.",
    "hi": "केवल डेमो रिकॉर्ड के आधार पर शैक्षिक अनुमान — यह आधिकारिक क्रेडिट स्कोर या ऋणदाता का निर्णय नहीं है। Paytm Saheli ऋण स्वीकृत या वितरित नहीं करता।",
    "ta": "டெமோ தரவுகளின் அடிப்படையில் கல்வி மதிப்பீடு மட்டுமே — இது அதிகாரப்பூர்வ கிரெடிட் ஸ்கோர் அல்லது கடன் வழங்குநர் முடிவு அல்ல. Paytm Saheli கடன்களை அங்கீகரிக்காது.",
}


def normalize_lang(lang: str | None) -> str:
    if lang in ("en", "te", "hi", "ta"):
        return lang
    return "en"
