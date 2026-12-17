import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CalendarClock,
  Plus,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dashboardAPI, transactionsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import TransactionModal from "../components/TransactionModal";
import {
  AlertBanner,
  LoadingSpinner,
  RiskBadge,
  formatINR,
} from "../components/UIPrimitives";

const PIE_COLORS = ["#002970", "#00BAF2", "#0052CC", "#10B981", "#F59E0B", "#6366F1", "#EC4899"];
const CATEGORIES = ["All", "Sales", "Inventory", "Transportation", "Electricity", "Rent", "Food", "Marketing", "Other"];

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, translateCategory, translateRisk } = useTranslation();

  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filters, setFilters] = useState({
    start_date: "",
    end_date: "",
    category: "All",
    type: "all",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState("expense");
  const [savingTx, setSavingTx] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;
      if (filters.category !== "All") params.category = filters.category;
      if (filters.type !== "all") params.type = filters.type;

      const [sumRes, chartRes] = await Promise.all([
        dashboardAPI.summary(params),
        dashboardAPI.charts({ period: "monthly" }),
      ]);
      setSummary(sumRes.data);
      setCharts(chartRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleAddTx = async (payload) => {
    setSavingTx(true);
    try {
      const { data } = await transactionsAPI.create(payload);
      setModalOpen(false);
      setSuccess(
        data.is_flagged
          ? `Transaction saved and flagged as ${data.risk_level} risk for your review.`
          : "Transaction recorded and dashboard updated."
      );
      await fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save transaction.");
    } finally {
      setSavingTx(false);
    }
  };

  if (loading && !summary) {
    return <LoadingSpinner label={t.common.loading} />;
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">
            {t.dashboard.welcome}, {user?.full_name}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.profile?.business_name} • {user?.profile?.business_location}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
          <Link to="/assistant" className="saheli-btn-cyan">
            <Bot className="h-4 w-4" />
            {t.dashboard.askSaheli}
          </Link>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="saheli-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.totalIncome}</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(summary?.total_income)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            This month: {formatINR(summary?.monthly_income)}
          </div>
        </div>

        <div className="saheli-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.totalExpenses}</span>
            <div className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowDownRight className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {formatINR(summary?.total_expenses)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            This month: {formatINR(summary?.monthly_expenses)}
          </div>
        </div>

        <div className="saheli-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.dashboard.availableBalance}
            </span>
            <div className="h-8 w-8 rounded-lg bg-saheli-sky text-saheli-navy flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-saheli-navy mt-2">
            {formatINR(summary?.available_balance)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {summary?.transaction_count || 0} recorded entries
          </div>
        </div>

        <div className="saheli-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.dashboard.monthlySavings}
            </span>
            <div className="h-8 w-8 rounded-lg bg-cyan-50 text-saheli-cyan flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-extrabold mt-2 ${
              (summary?.monthly_savings || 0) >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {formatINR(summary?.monthly_savings)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Open security alerts: {summary?.open_alerts_count || 0}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="saheli-card p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters((f) => ({ ...f, start_date: e.target.value }))}
            className="saheli-input py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={filters.end_date}
            onChange={(e) => setFilters((f) => ({ ...f, end_date: e.target.value }))}
            className="saheli-input py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            {t.common.category}
          </label>
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="saheli-input py-1.5 text-xs"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? t.common.all : translateCategory(c)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Type</label>
          <select
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            className="saheli-input py-1.5 text-xs"
          >
            <option value="all">{t.common.all}</option>
            <option value="income">{t.common.income}</option>
            <option value="expense">{t.common.expense}</option>
          </select>
        </div>
        <button
          onClick={() =>
            setFilters({ start_date: "", end_date: "", category: "All", type: "all" })
          }
          className="saheli-btn-outline py-1.5 text-xs"
        >
          Reset
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 saheli-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-saheli-navy">
              {t.dashboard.incomeVsExpense}
            </h2>
            <span className="text-xs text-slate-500">Monthly Overview</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.monthly_overview || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Bar dataKey="income" name={t.common.income} fill="#002970" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name={t.common.expense} fill="#00BAF2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 saheli-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-saheli-navy">
              {t.dashboard.categoryBreakdown}
            </h2>
            <span className="text-xs text-slate-500">Current Month</span>
          </div>
          {charts?.category_breakdown?.length ? (
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.category_breakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {charts.category_breakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatINR(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {charts.category_breakdown.slice(0, 5).map((item, idx) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="text-slate-700 font-medium">
                        {translateCategory(item.category)}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-16 text-center">{t.common.noData}</p>
          )}
        </div>
      </div>

      {/* Bottom Grid: Recent Transactions + Fraud Alerts + Pending Bills */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 saheli-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-saheli-navy">
              {t.dashboard.recentTransactions}
            </h2>
            <Link to="/transactions" className="text-xs font-semibold text-saheli-blue hover:underline">
              {t.dashboard.viewAll}
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(summary?.recent_transactions || []).slice(0, 6).map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {tx.description}
                    </span>
                    {tx.is_flagged && (
                      <RiskBadge level={tx.risk_level} label={translateRisk(tx.risk_level)} />
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {translateCategory(tx.category)} • {tx.payment_method} •{" "}
                    {new Date(tx.transaction_date).toLocaleDateString()}
                  </div>
                </div>
                <div
                  className={`text-sm font-bold shrink-0 ${
                    tx.type === "income" ? "text-emerald-600" : "text-slate-900"
                  }`}
                >
                  {tx.type === "income" ? "+" : "-"}
                  {formatINR(tx.amount)}
                </div>
              </div>
            ))}
            {!summary?.recent_transactions?.length && (
              <p className="text-sm text-slate-500 py-8 text-center">{t.common.noData}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Fraud Alerts Card */}
          <div className="saheli-card p-5 border-l-4 border-l-rose-500">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <h2 className="text-base font-bold text-saheli-navy">
                  {t.dashboard.fraudAlerts}
                </h2>
              </div>
              <Link to="/fraud-alerts" className="text-xs font-semibold text-saheli-blue hover:underline">
                {t.dashboard.viewAll}
              </Link>
            </div>
            <div className="space-y-2.5">
              {(summary?.security_alerts || []).slice(0, 3).map((al) => (
                <div key={al.id} className="rounded-xl bg-rose-50/70 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <RiskBadge level={al.risk_level} label={translateRisk(al.risk_level)} />
                    <span className="text-slate-500">{al.status}</span>
                  </div>
                  <p className="text-slate-700 font-medium">{al.reason}</p>
                </div>
              ))}
              {!summary?.security_alerts?.length && (
                <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                  No open security alerts right now.
                </p>
              )}
            </div>
          </div>

          {/* Pending Bills Card */}
          <div className="saheli-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <CalendarClock className="h-4 w-4 text-saheli-blue" />
              <h2 className="text-base font-bold text-saheli-navy">
                {t.dashboard.pendingBills}
              </h2>
            </div>
            <div className="space-y-2">
              {(summary?.pending_bills || []).map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-100 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">{bill.description}</div>
                    <div className="text-slate-500">{bill.merchant_or_party || translateCategory(bill.category)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-amber-900">{formatINR(bill.amount)}</div>
                    <div className="text-[10px] font-semibold text-amber-700">{bill.bill_status}</div>
                  </div>
                </div>
              ))}
              {!summary?.pending_bills?.length && (
                <p className="text-xs text-slate-500">All bills are up to date.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddTx}
        defaultType={modalType}
        saving={savingTx}
      />
    </div>
  );
}
