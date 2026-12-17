import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, HelpCircle, ShieldPlus, XCircle } from "lucide-react";
import { insuranceAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner, LoadingSpinner } from "../components/UIPrimitives";

const INS_CATEGORIES = [
  "All",
  "Health Insurance",
  "Shop Insurance",
  "Business Insurance",
  "Personal Accident Insurance",
  "Asset Protection",
];

export default function InsurancePage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await insuranceAPI.products(category);
      setProducts(data.products || []);
      setNotice(data.notice || "");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load sample insurance guides.");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.insurance}</h1>
        <p className="text-sm text-slate-500">
          Simple educational guides to understand health, shop, business, accident, and asset protection.
        </p>
      </div>

      {notice && <AlertBanner type="warning" message={notice} />}
      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {INS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
              category === cat
                ? "bg-saheli-navy text-white border-saheli-navy"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label={t.common.loading} />
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {products.map((p) => (
            <div key={p.id} className="saheli-card p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-saheli-sky px-2.5 py-0.5 text-[11px] font-bold text-saheli-navy">
                      <ShieldPlus className="h-3.5 w-3.5 text-saheli-cyan" />
                      {p.category} • SAMPLE GUIDE
                    </span>
                    <h2 className="text-lg font-extrabold text-saheli-navy mt-2">{p.name}</h2>
                    <p className="text-xs text-slate-500">{p.tagline}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-saheli-ice p-3.5 text-xs text-slate-700 leading-relaxed">
                  <strong>Coverage Overview:</strong> {p.coverage_overview}
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" />
                    Important Benefits
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 pl-5 list-disc">
                    {p.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-rose-700 flex items-center gap-1">
                    <XCircle className="h-4 w-4" />
                    Common Exclusions
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 pl-5 list-disc">
                    {p.exclusions.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-saheli-navy flex items-center gap-1">
                    <HelpCircle className="h-4 w-4 text-saheli-cyan" />
                    Questions to Ask Before Purchasing
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 pl-5 list-disc">
                    {p.questions_to_ask.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-saheli-blue">{p.sample_premium_range}</span>
                <span className="text-slate-400">Educational sample only</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
