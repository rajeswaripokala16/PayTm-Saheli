import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { AlertBanner, SaheliLogo } from "../components/UIPrimitives";

const DEMO_ACCOUNTS = [
  {
    name: "Lakshmi Devi",
    business: "Lakshmi Boutique & Tailoring (Hyderabad)",
    email: "lakshmi@saheli.demo",
    langBadge: "English",
  },
  {
    name: "Padma Reddy",
    business: "Padma Handloom Sarees (Vijayawada)",
    email: "padma@saheli.demo",
    langBadge: "తెలుగు",
  },
  {
    name: "Sunita Sharma",
    business: "Sunita Kirana & Daily Needs (Jaipur)",
    email: "sunita@saheli.demo",
    langBadge: "हिन्दी",
  },
  {
    name: "Kavitha Murugan",
    business: "Kavitha Homemade Snacks (Madurai)",
    email: "kavitha@saheli.demo",
    langBadge: "தமிழ்",
  },
];

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(identifier, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (email) => {
    setError("");
    setSubmitting(true);
    try {
      await login(email, "Saheli@123");
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to login with demo account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-saheli-ice flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <SaheliLogo />
        </Link>
        <LanguageSwitcher />
      </div>

      <div className="max-w-5xl w-full mx-auto my-8 grid lg:grid-cols-12 gap-6 items-start">
        {/* Login Form */}
        <div className="lg:col-span-6 saheli-card p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.login}</h1>
            <p className="text-sm text-slate-500 mt-1">{t.tagline}</p>
          </div>

          {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email or Mobile Number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="saheli-input"
                placeholder="lakshmi@saheli.demo or 9848011223"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="saheli-input"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="saheli-btn-primary w-full py-3"
            >
              <KeyRound className="h-4 w-4" />
              {submitting ? t.common.loading : t.nav.login}
            </button>
          </form>

          <p className="text-sm text-center text-slate-600">
            New to Paytm Saheli?{" "}
            <Link to="/register" className="font-bold text-saheli-blue hover:underline">
              {t.nav.register}
            </Link>
          </p>
        </div>

        {/* One-Click Demo Accounts */}
        <div className="lg:col-span-6 saheli-card p-6 sm:p-8 space-y-4 bg-gradient-to-br from-white to-saheli-sky/50">
          <div className="flex items-center gap-2 text-saheli-navy">
            <Sparkles className="h-5 w-5 text-saheli-cyan" />
            <h2 className="text-lg font-bold">1-Click Hackathon Demo Logins</h2>
          </div>
          <p className="text-xs text-slate-600">
            Each persona includes 4 months of synthetic transactions, savings goals, credit-readiness
            metrics, and flagged fraud alerts. Password for all demo accounts:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-saheli-navy">
              Saheli@123
            </code>
          </p>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin(acc.email)}
                className="w-full text-left rounded-xl border border-slate-200 bg-white p-3.5 hover:border-saheli-cyan hover:shadow-sm transition flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-saheli-navy">{acc.name}</span>
                    <span className="rounded-full bg-saheli-sky px-2 py-0.5 text-[10px] font-bold text-saheli-navy">
                      {acc.langBadge}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{acc.business}</div>
                  <div className="text-[11px] text-slate-400">{acc.email}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-saheli-cyan shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">{t.common.demoBanner}</div>
    </div>
  );
}
