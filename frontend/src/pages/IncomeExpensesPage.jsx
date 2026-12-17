import { useCallback, useEffect, useState } from "react";
import { Plus, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dashboardAPI, transactionsAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import TransactionModal from "../components/TransactionModal";
import { AlertBanner, LoadingSpinner, formatINR } from "../components/UIPrimitives";

export default function IncomeExpensesPage() {
  const { t, translateCategory } = useTranslation();
  const [charts, setCharts] = useState(null);
  const [periodTab, setPeriodTab] = useState("monthly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState("income");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await dashboardAPI.charts({ period: periodTab });
      setCharts(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load income & expense analysis.");
    } finally {
      setLoading(false);
    }
  }, [periodTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await transactionsAPI.create(payload);
      setModalOpen(false);
      setSuccess("Entry added and summaries recalculated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save transaction.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !charts) {
    return <LoadingSpinner label={t.common.loading} />;
  }

  const seriesMap = {
    daily: charts?.daily_overview || [],
    weekly: charts?.weekly_overview || [],
    monthly: charts?.monthly_overview || [],
  };
  const activeSeries = seriesMap[periodTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.incomeExpenses}</h1>
          <p className="text-sm text-slate-500">
            Daily, weekly, and monthly profit & expense analysis with auto-categorization.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setModalType("income");
              setModalOpen(true);
            }}
            className="saheli-btn-outline border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          >
            <Plus className="h-4 w-4" />
            {t.common.addIncome}
          </button>
          <button
            onClick={() => {
              setModalType("expense");
              setModalOpen(true);
            }}
            className="saheli-btn-primary"
          >
            <Plus className="h-4 w-4" />
            {t.common.addExpense}
          </button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      {/* Daily / Weekly / Monthly Summary Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { key: "daily", title: "Today's Summary" },
          { key: "weekly", title: "Last 7 Days Summary" },
          { key: "monthly", title: "This Month Summary" },
        ].map((box) => {
          const item = charts?.summaries?.[box.key] || { income: 0, expense: 0, net: 0, count: 0 };
          return (
            <div key={box.key} className="saheli-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-saheli-navy">{box.title}</h2>
                <span className="text-xs text-slate-500">{item.count} txns</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div>
                  <div className="text-slate-500">{t.common.income}</div>
                  <div className="font-bold text-emerald-600">{formatINR(item.income)}</div>
                </div>
                <div>
                  <div className="text-slate-500">{t.common.expense}</div>
                  <div className="font-bold text-rose-600">{formatINR(item.expense)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Net</div>
                  <div className="font-bold text-saheli-navy">{formatINR(item.net)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Period Switch & Trend Chart */}
      <div className="saheli-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-saheli-cyan" />
            <h2 className="text-base font-bold text-saheli-navy">
              Profit & Expense Trend ({periodTab})
            </h2>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {["daily", "weekly", "monthly"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriodTab(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                  periodTab === p
                    ? "bg-white text-saheli-navy shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Area
                  type="monotone"
                  dataKey="income"
                  name={t.common.income}
                  stroke="#059669"
                  fill="#10B981"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name={t.common.expense}
                  stroke="#002970"
                  fill="#00BAF2"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.category_breakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="category"
                  tickFormatter={(c) => translateCategory(c)}
                  tick={{ fontSize: 11 }}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Bar dataKey="amount" name={t.common.expense} fill="#0052CC" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        defaultType={modalType}
        saving={saving}
      />
    </div>
  );
}
