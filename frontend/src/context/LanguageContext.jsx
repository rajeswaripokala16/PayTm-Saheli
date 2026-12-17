import { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGES, TRANSLATIONS } from "../translations";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem("saheli_language") || "en";
  });

  const [autoSpeak, setAutoSpeak] = useState(() => {
    return localStorage.getItem("saheli_auto_speak") === "true";
  });

  const [speechRate, setSpeechRate] = useState(() => {
    const saved = parseFloat(localStorage.getItem("saheli_speech_rate") || "1.0");
    return Number.isNaN(saved) ? 1.0 : saved;
  });

  const setLanguage = (code) => {
    const valid = LANGUAGES.some((l) => l.code === code) ? code : "en";
    setLanguageState(valid);
    localStorage.setItem("saheli_language", valid);
  };

  useEffect(() => {
    localStorage.setItem("saheli_auto_speak", String(autoSpeak));
  }, [autoSpeak]);

  useEffect(() => {
    localStorage.setItem("saheli_speech_rate", String(speechRate));
  }, [speechRate]);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const activeLangMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const translateCategory = (cat) => t.categories?.[cat] || cat;
  const translateRisk = (level) => t.risk?.[level] || level;
  const translateComplaintStatus = (st) => t.complaintStatus?.[st] || st;

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        activeLangMeta,
        autoSpeak,
        setAutoSpeak,
        speechRate,
        setSpeechRate,
        translateCategory,
        translateRisk,
        translateComplaintStatus,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useTranslation must be used within LanguageProvider");
  return ctx;
}
