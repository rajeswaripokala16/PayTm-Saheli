import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, FileWarning, HelpCircle, Send } from "lucide-react";
import { complaintsAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner, EmptyState, LoadingSpinner } from "../components/UIPrimitives";

const COMPLAINT_CATEGORIES = [
  "Suspicious UPI Debit",
  "Unauthorized Payment Request",
  "Payment Failed / Money Deducted",
  "Phishing / Fake KYC Call",
  "Merchant Settlement Delay",
  "Other Support Issue",
];

export default function GrievancePage() {
  const { t, translateComplaintStatus } = useTranslation();
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    category: COMPLAINT_CATEGORIES[0],
    transaction_ref: searchParams.get("ref") || "",
    description: "",
    attachment_name: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await complaintsAPI.list();
      setComplaints(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load complaint history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const { data } = await complaintsAPI.create({
        category: form.category,
        transaction_ref: form.transaction_ref || undefined,
        description: form.description,
        attachment_name: form.attachment_name || undefined,
      });
      setForm({ category: COMPLAINT_CATEGORIES[0], transaction_ref: "", description: "", attachment_name: "" });
      setSuccess(`Simulated grievance ticket ${data.ticket_number} submitted.`);
      await loadComplaints();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const advanceDemoStatus = async (c) => {
    const nextStatus = c.status === "Submitted" ? "Under Review" : "Resolved";
    try {
      await complaintsAPI.updateStatus(c.id, {
        status: nextStatus,
        resolution_notes:
          nextStatus === "Resolved"
            ? "Simulated support resolved ticket with safety guidance."
            : "Simulated support agent reviewing transaction reference.",
      });
      setSuccess(`Ticket ${c.ticket_number} moved to ${nextStatus}.`);
      await loadComplaints();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update status.");
    }
  };

  const statusBadge = (st) => {
    if (st === "Resolved") return "bg-emerald-100 text-emerald-700";
    if (st === "Under Review") return "bg-amber-100 text-amber-800";
    return "bg-saheli-sky text-saheli-navy";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.grievance}</h1>
        <p className="text-sm text-slate-500">
          Submit simulated support tickets, attach reference IDs, and track status.
        </p>
      </div>

      <AlertBanner
        type="info"
        message="Simulated Grievance Workflow: Tickets submitted here demonstrate how Paytm Saheli tracks complaints and guides users. They are NOT submitted to Paytm's live customer support."
      />
      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Submit Form + Mini Support Assistant */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleSubmit} className="saheli-card p-5 space-y-4">
            <h2 className="text-base font-bold text-saheli-navy">Submit a Complaint</h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="saheli-input"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Transaction Reference ID
              </label>
              <input
                type="text"
                value={form.transaction_ref}
                onChange={(e) => setForm((f) => ({ ...f, transaction_ref: e.target.value }))}
                className="saheli-input"
                placeholder="e.g. TXN1ANOM01"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Describe Your Issue (min 10 chars) *
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="saheli-input"
                placeholder="Explain what happened, amount, and date..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Supporting Screenshot / Document (Optional)
              </label>
              <input
                type="file"
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    attachment_name: e.target.files?.[0]?.name || "",
                  }))
                }
                className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-saheli-sky file:px-3 file:py-2 file:text-xs file:font-semibold file:text-saheli-navy"
              />
              {form.attachment_name && (
                <p className="text-[11px] text-emerald-700 mt-1">
                  Attached: {form.attachment_name}
                </p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="saheli-btn-primary w-full">
              <Send className="h-4 w-4" />
              {submitting ? t.common.loading : "Submit Simulated Ticket"}
            </button>
          </form>

          {/* Support Guidance Assistant */}
          <div className="saheli-card p-5 bg-saheli-sky/40 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-saheli-navy">
              <HelpCircle className="h-4 w-4 text-saheli-cyan" />
              Saheli Support Guide: Reporting Fraud Safely
            </div>
            <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-4">
              <li>Save the transaction reference ID and take a screenshot immediately.</li>
              <li>Never call unknown helpline numbers found on search ads; use official in-app support or national cyber helpline <strong>1930</strong> / cybercrime.gov.in in real emergencies.</li>
              <li>Never share OTP, UPI PIN, or remote screen-sharing apps with anyone claiming to refund money.</li>
            </ul>
          </div>
        </div>

        {/* Complaint History */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-saheli-navy">Complaint History & Tracking</h2>
          {loading ? (
            <LoadingSpinner label={t.common.loading} />
          ) : complaints.length === 0 ? (
            <EmptyState
              icon={FileWarning}
              title="No complaints submitted"
              description="Submitted grievance tickets and their tracking statuses will appear here."
            />
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="saheli-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-bold text-saheli-blue">
                      {c.ticket_number}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{c.category}</h3>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge(c.status)}`}>
                    {translateComplaintStatus(c.status)}
                  </span>
                </div>

                <p className="text-sm text-slate-700">{c.description}</p>

                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                  {c.transaction_ref && <span>Ref: {c.transaction_ref}</span>}
                  {c.attachment_name && <span>Attachment: {c.attachment_name}</span>}
                  <span>Created: {new Date(c.created_at).toLocaleDateString()}</span>
                </div>

                {c.resolution_notes && (
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
                    <strong>Support Note:</strong> {c.resolution_notes}
                  </div>
                )}

                {c.status !== "Resolved" && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => advanceDemoStatus(c)}
                      className="saheli-btn-outline py-1.5 px-3 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Simulate Next Status ({c.status === "Submitted" ? "Under Review" : "Resolved"})
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
