import { useCallback, useEffect, useState } from "react";
import { PiggyBank, Plus, Sparkles, Trash2 } from "lucide-react";
import { savingsAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner, EmptyState, LoadingSpinner, formatINR } from "../components/UIPrimitives";

export default function SavingsPlannerPage() {
  const { t, language } = useTranslation();
  const [rec, setRec] = useState(null);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    title: "",
    target_amount: "",
    current_amount: "0",
    frequency: "monthly",
    notes: "",
  });
  const [creating, setCreating] = useState(false);

  const loadSavings = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, goalsRes] = await Promise.all([
        savingsAPI.recommendation(language),
        savingsAPI.goals(),
      ]);
      setRec(recRes.data);
      setGoals(goalsRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load savings planner.");
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    loadSavings();
  }, [loadSavings]);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      await savingsAPI.createGoal({
        title: form.title,
        target_amount: parseFloat(form.target_amount),
        current_amount: parseFloat(form.current_amount || "0"),
        frequency: form.frequency,
        notes: form.notes || undefined,
      });
      setForm({ title: "", target_amount: "", current_amount: "0", frequency: "monthly", notes: "" });
      setSuccess("Savings goal created! (Tracking plan only — no automatic fund transfer.)");
      await loadSavings();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create savings goal.");
    } finally {
      setCreating(false);
    }
  };

  const handleAddProgress = async (goal, amount) => {
    try {
      await savingsAPI.updateGoal(goal.id, { add_amount: amount });
      setSuccess(`Logged +${formatINR(amount)} progress toward "${goal.title}".`);
      await loadSavings();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update goal.");
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await savingsAPI.deleteGoal(id);
      setSuccess("Savings goal removed.");
      await loadSavings();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete goal.");
    }
  };

  if (loading && !rec) {
    return <LoadingSpinner label={t.common.loading} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.savings}</h1>
        <p className="text-sm text-slate-500">
          AI-suggested weekly & monthly savings targets calculated from your real business cash flow.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      {/* AI Recommendation Card */}
      {rec && (
        <div className="saheli-card p-6 bg-gradient-to-br from-saheli-navy to-saheli-blue text-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-saheli-cyan" />
              <h2 className="text-lg font-bold">Personalized AI Savings Target</h2>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              {rec.disclaimer}
            </span>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white/10 p-3.5">
              <div className="text-xs text-white/75">Monthly Income</div>
              <div className="text-xl font-extrabold">{formatINR(rec.monthly_income)}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <div className="text-xs text-white/75">Monthly Expenses</div>
              <div className="text-xl font-extrabold">{formatINR(rec.monthly_expenses)}</div>
            </div>
            <div className="rounded-xl bg-saheli-cyan/25 border border-saheli-cyan/40 p-3.5">
              <div className="text-xs text-saheli-sky">Suggested Monthly Target</div>
              <div className="text-xl font-extrabold">{formatINR(rec.suggested_monthly_target)}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <div className="text-xs text-white/75">Suggested Weekly Target</div>
              <div className="text-xl font-extrabold">{formatINR(rec.suggested_weekly_target)}</div>
            </div>
          </div>

          <p className="text-sm text-white/90 bg-white/10 rounded-xl p-3.5 leading-relaxed">
            <strong>How we calculated this:</strong> {rec.explanation}
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Create Goal Form */}
        <form onSubmit={handleCreateGoal} className="lg:col-span-4 saheli-card p-5 space-y-4">
          <h3 className="text-base font-bold text-saheli-navy">Create New Savings Goal</h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Goal Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="saheli-input"
              placeholder="e.g. Festive Inventory Reserve"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Target (₹) *
              </label>
              <input
                type="number"
                required
                min="100"
                value={form.target_amount}
                onChange={(e) => setForm((f) => ({ ...f, target_amount: e.target.value }))}
                className="saheli-input"
                placeholder="15000"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Saved So Far (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.current_amount}
                onChange={(e) => setForm((f) => ({ ...f, current_amount: e.target.value }))}
                className="saheli-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Frequency</label>
            <select
              value={form.frequency}
              onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
              className="saheli-input"
            >
              <option value="monthly">Monthly Target</option>
              <option value="weekly">Weekly Target</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="saheli-input"
              placeholder="Optional reminder"
            />
          </div>

          <button type="submit" disabled={creating} className="saheli-btn-primary w-full">
            <Plus className="h-4 w-4" />
            {creating ? t.common.loading : "Save Goal"}
          </button>
        </form>

        {/* Goals List */}
        <div className="lg:col-span-8 space-y-4">
          {goals.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="No savings goals yet"
              description="Create a monthly or weekly goal to track your business cushion."
            />
          ) : (
            goals.map((g) => {
              const pct = Math.min(100, Math.round((g.current_amount / (g.target_amount || 1)) * 100));
              return (
                <div key={g.id} className="saheli-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-saheli-navy">{g.title}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            g.status === "Completed"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-saheli-sky text-saheli-navy"
                          }`}
                        >
                          {g.status} • {g.frequency}
                        </span>
                      </div>
                      {g.notes && <p className="text-xs text-slate-500 mt-1">{g.notes}</p>}
                    </div>

                    <button
                      onClick={() => handleDeleteGoal(g.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Delete goal"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600">
                        Saved: {formatINR(g.current_amount)} of {formatINR(g.target_amount)}
                      </span>
                      <span className="text-saheli-navy">{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-saheli-navy to-saheli-cyan transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {[500, 1000, 2500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleAddProgress(g, amt)}
                        className="saheli-btn-outline py-1.5 px-3 text-xs"
                      >
                        + Log {formatINR(amt)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
