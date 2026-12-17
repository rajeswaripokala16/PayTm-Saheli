import { useCallback, useEffect, useState } from "react";
import { BadgeIndianRupee, CheckSquare, Info, Square } from "lucide-react";
import { creditAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner, LoadingSpinner, formatINR } from "../components/UIPrimitives";

export default function CreditReadinessPage() {
  const { t, language } = useTranslation();
  const [data, setData] = useState(null);
  const [checkedDocs, setCheckedDocs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCredit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await creditAPI.readiness(language);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load credit readiness.");
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    loadCredit();
  }, [loadCredit]);

  if (loading && !data) {
    return <LoadingSpinner label={t.common.loading} />;
  }

  const toggleDoc = (idx) => {
    setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.credit}</h1>
        <p className="text-sm text-slate-500">
          Transparent educational readiness indicators based on your business cash-flow records.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}

      {data && (
        <>
          <AlertBanner type="warning" message={data.disclaimer} />

          {/* Overview Hero */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 saheli-card p-6 bg-gradient-to-br from-saheli-navy to-saheli-blue text-white flex flex-col justify-between space-y-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                  <BadgeIndianRupee className="h-3.5 w-3.5 text-saheli-cyan" />
                  Educational Readiness Indicator (Demo Only)
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-5xl font-extrabold">{data.readiness_indicator}</span>
                  <span className="text-lg text-white/70">/ 100</span>
                </div>
                <div className="text-lg font-bold text-saheli-cyan mt-1">{data.readiness_tier}</div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs">
                <div>
                  <div className="text-white/75">Avg Monthly Income</div>
                  <div className="text-base font-bold">{formatINR(data.avg_monthly_income)}</div>
                </div>
                <div>
                  <div className="text-white/75">Avg Monthly Expense</div>
                  <div className="text-base font-bold">{formatINR(data.avg_monthly_expense)}</div>
                </div>
                <div>
                  <div className="text-white/75">Net Monthly Cash Flow</div>
                  <div className="text-base font-bold text-emerald-300">
                    {formatINR(data.net_monthly_cashflow)}
                  </div>
                </div>
                <div>
                  <div className="text-white/75">Months Tracked</div>
                  <div className="text-base font-bold">{data.months_tracked}</div>
                </div>
              </div>
            </div>

            {/* Factor Breakdown */}
            <div className="lg:col-span-7 saheli-card p-6 space-y-4">
              <h2 className="text-base font-bold text-saheli-navy">
                Factors Influencing Your Educational Indicator
              </h2>
              <div className="space-y-3">
                {data.factors.map((f) => {
                  const pct = Math.round((f.points / f.max_points) * 100);
                  return (
                    <div key={f.factor} className="rounded-xl border border-slate-100 bg-saheli-ice/50 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold text-slate-800">{f.factor}</span>
                        <span className="text-xs font-bold text-saheli-navy">
                          {f.status} ({f.points}/{f.max_points})
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-saheli-cyan"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-600">{f.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Document Checklist + Guidance */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="saheli-card p-6 space-y-4">
              <h2 className="text-base font-bold text-saheli-navy">
                Micro-Enterprise Document Readiness Checklist
              </h2>
              <p className="text-xs text-slate-500">
                Keep these documents organized when exploring credit with an RBI-regulated bank or NBFC:
              </p>
              <div className="space-y-2.5">
                {data.document_checklist.map((doc, idx) => {
                  const checked = Boolean(checkedDocs[idx]);
                  return (
                    <button
                      key={doc.item}
                      type="button"
                      onClick={() => toggleDoc(idx)}
                      className="w-full text-left flex items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition"
                    >
                      {checked ? (
                        <CheckSquare className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <div className={`text-sm font-semibold ${checked ? "line-through text-slate-400" : "text-slate-800"}`}>
                          {doc.item}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {doc.category} {doc.essential ? "• Commonly required" : "• Helpful supporting proof"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="saheli-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-saheli-cyan" />
                <h2 className="text-base font-bold text-saheli-navy">
                  Educational Loan Eligibility Guidance
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                {data.educational_guidance.map((tip, i) => (
                  <li key={i} className="rounded-xl bg-saheli-sky/60 p-3.5 border border-saheli-cyan/20">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
