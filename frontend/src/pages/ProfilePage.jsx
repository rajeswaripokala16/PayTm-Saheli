import { useEffect, useState } from "react";
import { Save, User } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { LANGUAGES } from "../translations";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner } from "../components/UIPrimitives";

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { t, setLanguage } = useTranslation();

  const [form, setForm] = useState({
    full_name: "",
    business_name: "",
    business_category: "",
    business_location: "",
    preferred_language: "en",
    monthly_target_income: "35000",
    upi_consent_enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || "",
        business_name: user.profile?.business_name || "",
        business_category: user.profile?.business_category || "",
        business_location: user.profile?.business_location || "",
        preferred_language: user.preferred_language || "en",
        monthly_target_income: String(user.profile?.monthly_target_income || 35000),
        upi_consent_enabled: Boolean(user.profile?.upi_consent_enabled ?? true),
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await authAPI.updateProfile({
        full_name: form.full_name,
        business_name: form.business_name,
        business_category: form.business_category,
        business_location: form.business_location,
        preferred_language: form.preferred_language,
        monthly_target_income: parseFloat(form.monthly_target_income || "35000"),
        upi_consent_enabled: form.upi_consent_enabled,
      });
      setLanguage(form.preferred_language);
      await refreshProfile();
      setSuccess("Profile and business details updated successfully.");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.profile}</h1>
        <p className="text-sm text-slate-500">
          Manage your entrepreneur profile, business details, and data-consent preference.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      <form onSubmit={handleSubmit} className="saheli-card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="h-12 w-12 rounded-2xl bg-saheli-sky text-saheli-navy flex items-center justify-center">
            <User className="h-6 w-6" />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900">{user?.full_name}</div>
            <div className="text-xs text-slate-500">
              {user?.email} • {user?.mobile_number}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              className="saheli-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Preferred Language
            </label>
            <select
              value={form.preferred_language}
              onChange={(e) => setForm((f) => ({ ...f, preferred_language: e.target.value }))}
              className="saheli-input"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} ({l.label})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Business Name
            </label>
            <input
              type="text"
              required
              value={form.business_name}
              onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
              className="saheli-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Business Category
            </label>
            <input
              type="text"
              required
              value={form.business_category}
              onChange={(e) => setForm((f) => ({ ...f, business_category: e.target.value }))}
              className="saheli-input"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Business Location
            </label>
            <input
              type="text"
              required
              value={form.business_location}
              onChange={(e) => setForm((f) => ({ ...f, business_location: e.target.value }))}
              className="saheli-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Monthly Income Goal (₹)
            </label>
            <input
              type="number"
              min="1000"
              value={form.monthly_target_income}
              onChange={(e) => setForm((f) => ({ ...f, monthly_target_income: e.target.value }))}
              className="saheli-input"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl bg-saheli-ice p-3.5 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={form.upi_consent_enabled}
            onChange={(e) => setForm((f) => ({ ...f, upi_consent_enabled: e.target.checked }))}
            className="mt-0.5 rounded border-slate-300"
          />
          <span>
            <strong>Explicit Insights Consent:</strong> Allow Paytm Saheli to analyze my recorded
            demo transactions for personalized cash-flow summaries and anomaly alerts.
          </span>
        </label>

        <button type="submit" disabled={saving} className="saheli-btn-primary">
          <Save className="h-4 w-4" />
          {saving ? t.common.loading : t.common.save}
        </button>
      </form>
    </div>
  );
}
