import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Database,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { aiAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { useVoice } from "../hooks/useVoice";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { AlertBanner, LoadingSpinner, formatINR } from "../components/UIPrimitives";

export default function AssistantPage() {
  const { t, language, autoSpeak, speechRate } = useTranslation();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [lastFacts, setLastFacts] = useState(null);
  const [lastDisclaimer, setLastDisclaimer] = useState("");
  const bottomRef = useRef(null);

  const {
    recognitionSupported,
    speechSynthesisSupported,
    isListening,
    isSpeaking,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoice({ language, rate: speechRate });

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const { data } = await aiAPI.history();
        setMessages(data);
      } catch {
        setError("Unable to load previous chat history.");
      } finally {
        setLoadingHistory(false);
      }
    };
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setError("");
    if (!textOverride) setInput("");

    const tempUserMsg = {
      id: `tmp-${Date.now()}`,
      role: "user",
      message: text,
      language,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setSending(true);

    try {
      const { data } = await aiAPI.chat({ message: text, language });
      const assistantMsg = {
        id: data.chat_id || `ai-${Date.now()}`,
        role: "assistant",
        message: data.reply,
        language: data.language,
        intent: data.intent,
        source_type: data.source_type,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setLastFacts(data.facts_used);
      setLastDisclaimer(data.disclaimer);

      if (autoSpeak && speechSynthesisSupported) {
        speak(data.reply);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to reach AI Saheli service.");
    } finally {
      setSending(false);
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening((transcript) => {
        setInput(transcript);
        sendMessage(transcript);
      });
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left: Chat & Voice Window */}
      <div className="lg:col-span-8 saheli-card flex flex-col h-[76vh] min-h-[520px] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-saheli-navy to-saheli-blue text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Bot className="h-5 w-5 text-saheli-cyan" />
            </div>
            <div>
              <h1 className="text-base font-bold">{t.assistant.title}</h1>
              <p className="text-[11px] text-white/80">
                {t.assistant.dbFactsBadge} • {language.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/30"
              >
                <VolumeX className="h-3.5 w-3.5" />
                {t.assistant.stopSpeaking}
              </button>
            )}
            <LanguageSwitcher compact />
          </div>
        </div>

        {/* Voice Unsupported or Error Banner */}
        <div className="px-4 pt-3 space-y-2">
          {!recognitionSupported && (
            <AlertBanner type="info" message={t.assistant.voiceUnsupported} />
          )}
          {voiceError && <AlertBanner type="warning" message={voiceError} />}
          {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {loadingHistory ? (
            <LoadingSpinner label={t.common.loading} />
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                      isUser
                        ? "bg-saheli-navy text-white rounded-tr-sm"
                        : "bg-saheli-ice border border-slate-200 text-slate-800 rounded-tl-sm"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between gap-3 mb-1.5 pb-1 border-b border-slate-200/70">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-saheli-navy">
                          <Sparkles className="h-3 w-3 text-saheli-cyan" />
                          {msg.source_type === "gemini"
                            ? t.assistant.geminiBadge
                            : t.assistant.ruleBadge}
                        </span>
                        {speechSynthesisSupported && (
                          <button
                            type="button"
                            onClick={() => (isSpeaking ? stopSpeaking() : speak(msg.message))}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-saheli-blue hover:underline"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            {t.assistant.readAloud}
                          </button>
                        )}
                      </div>
                    )}
                    <div>{msg.message}</div>
                  </div>
                </div>
              );
            })
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-saheli-sky px-4 py-2.5 text-xs font-semibold text-saheli-navy animate-pulse">
                Saheli is checking your ledger...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 sm:p-4 border-t border-slate-100 bg-white flex items-center gap-2"
        >
          {recognitionSupported && (
            <button
              type="button"
              onClick={handleMicToggle}
              className={`rounded-xl p-3 font-semibold transition shrink-0 ${
                isListening
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-saheli-sky text-saheli-navy hover:bg-saheli-cyan/30"
              }`}
              title={isListening ? t.assistant.listening : t.assistant.listen}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          )}

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.assistant.placeholder}
            className="saheli-input flex-1"
          />

          <button type="submit" disabled={sending || !input.trim()} className="saheli-btn-primary shrink-0">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t.assistant.send}</span>
          </button>
        </form>
      </div>

      {/* Right: Quick Prompts + Verified DB Facts + Disclaimer */}
      <div className="lg:col-span-4 space-y-5">
        <div className="saheli-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-saheli-navy">{t.assistant.quickPromptsTitle}</h2>
          <div className="space-y-2">
            {(t.assistant.quickPrompts || []).map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="w-full text-left rounded-xl border border-slate-200 bg-saheli-ice/60 hover:border-saheli-cyan hover:bg-saheli-sky/50 px-3 py-2 text-xs font-medium text-slate-700 transition"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {lastFacts && (
          <div className="saheli-card p-5 space-y-2.5 bg-emerald-50/50 border-emerald-200">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <Database className="h-4 w-4" />
              Verified Database Figures Used ({lastFacts.month})
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-white p-2 border border-emerald-100">
                <div className="text-slate-500">Income</div>
                <div className="font-bold text-slate-900">{formatINR(lastFacts.monthly_income_inr)}</div>
              </div>
              <div className="rounded-lg bg-white p-2 border border-emerald-100">
                <div className="text-slate-500">Expenses</div>
                <div className="font-bold text-slate-900">{formatINR(lastFacts.monthly_expenses_inr)}</div>
              </div>
              <div className="rounded-lg bg-white p-2 border border-emerald-100">
                <div className="text-slate-500">Net Surplus</div>
                <div className="font-bold text-emerald-700">{formatINR(lastFacts.monthly_net_cashflow_inr)}</div>
              </div>
              <div className="rounded-lg bg-white p-2 border border-emerald-100">
                <div className="text-slate-500">Open Alerts</div>
                <div className="font-bold text-rose-600">{lastFacts.open_fraud_alerts_count}</div>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 leading-relaxed">
          <strong>Important Notice:</strong>{" "}
          {lastDisclaimer ||
            "Responses combine your recorded database facts with educational AI estimates. Paytm Saheli does not offer certified financial advice, guarantee loans, or promise investment returns."}
        </div>
      </div>
    </div>
  );
}
