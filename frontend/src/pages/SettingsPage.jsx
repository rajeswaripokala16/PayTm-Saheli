import { useState } from "react";
import { Globe, ShieldCheck, Volume2 } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { LANGUAGES } from "../translations";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner } from "../components/UIPrimitives";

export default function SettingsPage() {
  const { refreshProfile } = useAuth();
  const {
    t,
    language,
    setLanguage,
    autoSpeak,
    setAutoSpeak,
    speechRate,
    setSpeechRate,
  } = useTranslation();
  const [savedMsg, setSavedMsg] = useState("");

  const handleLanguageSelect = async (code) => {
    setLanguage(code);
    try {
      await authAPI.updateProfile({ preferred_language: code });
      await refreshProfile();
      setSavedMsg("Language preference updated across interface, AI responses, and voice output.");
    } catch {
      setSavedMsg("Language updated locally.");
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.settings}</h1>
        <p className="text-sm text-slate-500">
          Configure your conversation language, voice playback, and privacy transparency.
        </p>
      </div>

      {savedMsg && <AlertBanner type="success" message={savedMsg} onClose={() => setSavedMsg("")} />}

      {/* Language Selection */}
      <div className="saheli-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-saheli-cyan" />
          <h2 className="text-base font-bold text-saheli-navy">Application & AI Language</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleLanguageSelect(lang.code)}
              className={`rounded-xl border p-4 text-left transition flex items-center justify-between ${
                language === lang.code
                  ? "border-saheli-navy bg-saheli-sky/70 ring-2 ring-saheli-cyan/40"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div>
                <div className="text-base font-bold text-saheli-navy">{lang.native}</div>
                <div className="text-xs text-slate-500">{lang.label}</div>
              </div>
              {language === lang.code && (
                <span className="rounded-full bg-saheli-navy px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Active
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Voice Settings */}
      <div className="saheli-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-saheli-cyan" />
          <h2 className="text-base font-bold text-saheli-navy">Voice Assistant Preferences</h2>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-slate-800">
              Auto-Read AI Saheli Replies Aloud
            </div>
            <div className="text-xs text-slate-500">
              Automatically speak responses using your browser's Speech Synthesis in the selected language.
            </div>
          </div>
          <input
            type="checkbox"
            checked={autoSpeak}
            onChange={(e) => setAutoSpeak(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Voice Speed</span>
            <span>{speechRate.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.7"
            max="1.3"
            step="0.1"
            value={speechRate}
            onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
            className="w-full accent-saheli-navy"
          />
        </div>
      </div>

      {/* Regulatory & Privacy Transparency */}
      <div className="saheli-card p-6 space-y-3 bg-saheli-ice/70">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-saheli-navy" />
          <h2 className="text-base font-bold text-saheli-navy">Privacy & Regulatory Boundaries</h2>
        </div>
        <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
          <li>All data in this hackathon prototype is synthetic/demo data scoped strictly to your authenticated user ID.</li>
          <li>Paytm Saheli does not execute real UPI payments, block bank accounts, approve loans, or sell live insurance policies.</li>
          <li>Live deployment would integrate with Paytm compliance, RBI-regulated banks/NBFCs, and IRDAI-authorized insurers with explicit user consent.</li>
        </ul>
      </div>
    </div>
  );
}
