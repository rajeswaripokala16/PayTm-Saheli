import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LANGUAGES } from "../translations";
import { useTranslation } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { AlertBanner, SaheliLogo } from "../components/UIPrimitives";

const BUSINESS_CATEGORIES = [
  "Tailoring & Apparel",
  "Kirana & Grocery",
  "Food & Catering",
  "Handloom & Retail",
  "Beauty & Wellness",
  "Handicrafts & Home Decor",
  "Dairy & Produce",
  "Other Micro-Business",
];

export default function RegisterPage() {
  const { register } = useAuth();
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    mobile_number: "",
    email: "",
    password: "",
    business_name: "",
    business_category: "Tailoring & Apparel",
    preferred_language: language || "en",
    business_location: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Registration failed. Please verify your inputs.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-saheli-ice flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <SaheliLogo />
        </Link>
        <LanguageSwitcher />
      </div>

      <div className="max-w-2xl w-full mx-auto my-8 saheli-card p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">
            Create Your Paytm Saheli Account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Set up your business profile in under a minute. Choose your preferred language.
          </p>
        </div>

        {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.full_name}
                onChange={handleChange("full_name")}
                className="saheli-input"
                placeholder="e.g. Ananya Kumari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                minLength={10}
                value={form.mobile_number}
                onChange={handleChange("mobile_number")}
                className="saheli-input"
                placeholder="e.g. 9876543210"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={handleChange("email")}
                className="saheli-input"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (min 6 chars) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange("password")}
                className="saheli-input"
                placeholder="Create a strong password"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.business_name}
                onChange={handleChange("business_name")}
                className="saheli-input"
                placeholder="e.g. Ananya Tailors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Category *
              </label>
              <select
                value={form.business_category}
                onChange={handleChange("business_category")}
                className="saheli-input"
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Language *
              </label>
              <select
                value={form.preferred_language}
                onChange={handleChange("preferred_language")}
                className="saheli-input"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Location *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.business_location}
                onChange={handleChange("business_location")}
                className="saheli-input"
                placeholder="e.g. Warangal, Telangana"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="saheli-btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? t.common.loading : t.nav.register}
          </button>
        </form>

        <p className="text-sm text-center text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-bold text-saheli-blue hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>

      <div className="text-center text-xs text-slate-500">{t.common.demoBanner}</div>
    </div>
  );
}
