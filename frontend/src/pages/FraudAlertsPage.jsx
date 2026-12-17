import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Flag, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { fraudAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import {
  AlertBanner,
  EmptyState,
  LoadingSpinner,
  RiskBadge,
  formatINR,
} from "../components/UIPrimitives";

export default function FraudAlertsPage() {
  const { t, language, translateRisk } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const [alRes, discRes] = await Promise.all([
        fraudAPI.alerts(),
        fraudAPI.disclaimer(language),
      ]);
      setAlerts(alRes.data);
      setDisclaimer(discRes.data.disclaimer);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load fraud alerts.");
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleAnalyze = async () => {
    setScanning(true);
    setError("");
    try {
      const { data } = await fraudAPI.analyze(language);
      setStats(data);
      setSuccess(
        `Scanned ${data.analyzed_transactions} expense entries. Baseline avg: ${formatINR(
          data.baseline_avg_expense
        )}. New alerts created: ${data.new_alerts_created}.`
      );
      await loadAlerts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to run anomaly scan.");
    } finally {
      setScanning(false);
    }
  };

  const handleReport = async (alert) => {
    try {
      await fraudAPI.report({
        alert_id: alert.id,
        transaction_id: alert.transaction_id,
        reason: "User confirmed suspicious alert from Security Center.",
        language,
      });
      setSuccess("Alert marked as Reported. You can also submit a formal ticket in Grievance Center.");
      await loadAlerts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to report alert.");
    }
  };

  if (loading && alerts.length === 0) {
    return <LoadingSpinner label={t.common.loading} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.fraud}</h1>
          <p className="text-sm text-slate-500">
            Trust as a Product Feature: transparent anomaly explanations and safety guidance.
          </p>
        </div>

        <button onClick={handleAnalyze} disabled={scanning} className="saheli-btn-primary">
          <RefreshCw className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} />
          {scanning ? "Scanning..." : "Run Anomaly Scan"}
        </button>
      </div>

      {disclaimer && <AlertBanner type="warning" message={disclaimer} />}
      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      {stats && (
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="saheli-card p-4">
            <div className="text-xs text-slate-500">Expenses Analyzed</div>
            <div className="text-xl font-extrabold text-saheli-navy">{stats.analyzed_transactions}</div>
          </div>
          <div className="saheli-card p-4">
            <div className="text-xs text-slate-500">Usual Expense Average</div>
            <div className="text-xl font-extrabold text-saheli-navy">
              {formatINR(stats.baseline_avg_expense)}
            </div>
          </div>
          <div className="saheli-card p-4">
            <div className="text-xs text-slate-500">Total Security Alerts</div>
            <div className="text-xl font-extrabold text-rose-600">{stats.total_alerts}</div>
          </div>
        </div>
      )}

      {alerts.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No suspicious patterns flagged"
          description="Your recorded demo transactions look consistent with your normal pattern."
        />
      ) : (
        <div className="space-y-4">
          {alerts.map((al) => (
            <div key={al.id} className="saheli-card p-5 space-y-3 border-l-4 border-l-rose-500">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="h-5 w-5 text-rose-600" />
                  <RiskBadge level={al.risk_level} label={`${translateRisk(al.risk_level)} Risk`} />
                  {al.transaction_amount != null && (
                    <span className="text-base font-extrabold text-slate-900">
                      {formatINR(al.transaction_amount)}
                    </span>
                  )}
                  {al.transaction_ref && (
                    <span className="text-xs font-mono text-slate-500">{al.transaction_ref}</span>
                  )}
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    al.status === "Reported"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {al.status}
                </span>
              </div>

              {al.transaction_description && (
                <div className="text-sm font-semibold text-slate-800">
                  {al.transaction_description}
                </div>
              )}

              <div className="rounded-xl bg-rose-50/70 p-3 text-xs text-slate-700">
                <strong>Why this was flagged:</strong> {al.reason}
              </div>

              <div className="rounded-xl bg-saheli-sky/60 p-3 text-xs text-saheli-navy">
                <strong>Recommended Safety Action:</strong> {al.recommended_action}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400">
                  Detected on {new Date(al.created_at).toLocaleString()}
                </span>
                <div className="flex gap-2">
                  {!al.user_reported && (
                    <button
                      onClick={() => handleReport(al)}
                      className="saheli-btn-outline border-rose-200 text-rose-700 hover:bg-rose-50 py-1.5 px-3 text-xs"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report Suspicious
                    </button>
                  )}
                  <Link
                    to={`/grievance?ref=${encodeURIComponent(al.transaction_ref || "")}`}
                    className="saheli-btn-primary py-1.5 px-3 text-xs"
                  >
                    Open Grievance Ticket
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
