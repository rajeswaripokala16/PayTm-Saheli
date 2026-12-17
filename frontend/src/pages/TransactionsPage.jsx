import { useCallback, useEffect, useState } from "react";
import { Eye, Flag, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { fraudAPI, transactionsAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import TransactionModal from "../components/TransactionModal";
import {
  AlertBanner,
  EmptyState,
  LoadingSpinner,
  RiskBadge,
  formatINR,
} from "../components/UIPrimitives";

const CATEGORIES = ["All", "Sales", "Inventory", "Transportation", "Electricity", "Rent", "Food", "Marketing", "Other"];

export default function TransactionsPage() {
  const { t, language, translateCategory, translateRisk } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [txType, setTxType] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [detailTx, setDetailTx] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== "All") params.category = category;
      if (txType !== "all") params.type = txType;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const { data } = await transactionsAPI.list(params);
      setTransactions(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, [search, category, txType, startDate, endDate]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleSave = async (payload) => {
    setSaving(true);
    setError("");
    try {
      if (editingTx) {
        await transactionsAPI.update(editingTx.id, payload);
        setSuccess("Transaction updated successfully.");
      } else {
        const { data } = await transactionsAPI.create(payload);
        setSuccess(
          data.is_flagged
            ? `Transaction added and flagged as ${data.risk_level} risk.`
            : "Transaction added successfully."
        );
      }
      setModalOpen(false);
      setEditingTx(null);
      await loadTransactions();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save transaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await transactionsAPI.remove(id);
      setSuccess("Transaction deleted.");
      await loadTransactions();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete transaction.");
    }
  };

  const handleReport = async (tx) => {
    try {
      await fraudAPI.report({
        transaction_id: tx.id,
        reason: "Flagged by user from Transactions ledger.",
        language,
      });
      setSuccess(`Transaction ${tx.transaction_ref} reported to Security Alerts.`);
      await loadTransactions();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to report transaction.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.transactions}</h1>
          <p className="text-sm text-slate-500">
            Search, filter, inspect, edit, or report suspicious entries.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="saheli-btn-primary"
        >
          <Plus className="h-4 w-4" />
          Add Transaction
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />}

      {/* Search & Filter Controls */}
      <div className="saheli-card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`${t.common.search} description, merchant, ref...`}
            className="saheli-input pl-9"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="saheli-input"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? `${t.common.category}: ${t.common.all}` : translateCategory(c)}
            </option>
          ))}
        </select>

        <select
          value={txType}
          onChange={(e) => setTxType(e.target.value)}
          className="saheli-input"
        >
          <option value="all">Type: {t.common.all}</option>
          <option value="income">{t.common.income}</option>
          <option value="expense">{t.common.expense}</option>
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="saheli-input text-xs px-2"
            title="Start Date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="saheli-input text-xs px-2"
            title="End Date"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label={t.common.loading} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t.common.noData}
          description="Try clearing your search filters or add a new income/expense entry."
        />
      ) : (
        <div className="saheli-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-saheli-ice border-b border-slate-200 text-xs font-bold text-saheli-navy uppercase">
                <tr>
                  <th className="px-4 py-3">{t.common.date}</th>
                  <th className="px-4 py-3">{t.common.description}</th>
                  <th className="px-4 py-3">{t.common.category}</th>
                  <th className="px-4 py-3">{t.common.paymentMethod}</th>
                  <th className="px-4 py-3">{t.common.amount}</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(tx.transaction_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{tx.description}</div>
                      <div className="text-xs text-slate-500">
                        {tx.merchant_or_party || "—"} • {tx.transaction_ref}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {translateCategory(tx.category)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{tx.payment_method}</td>
                    <td
                      className={`px-4 py-3 font-bold whitespace-nowrap ${
                        tx.type === "income" ? "text-emerald-600" : "text-slate-900"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge level={tx.risk_level} label={translateRisk(tx.risk_level)} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setDetailTx(tx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingTx(tx);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-saheli-blue hover:bg-saheli-sky"
                          title={t.common.edit}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleReport(tx)}
                          className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                          title="Report Suspicious"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title={t.common.delete}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {detailTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="saheli-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-saheli-navy">Transaction Details</h3>
              <button onClick={() => setDetailTx(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono font-semibold">{detailTx.transaction_ref}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount</span>
                <span className="font-bold">{formatINR(detailTx.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Type / Category</span>
                <span>
                  {detailTx.type} • {translateCategory(detailTx.category)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Party</span>
                <span>{detailTx.merchant_or_party || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method / Status</span>
                <span>
                  {detailTx.payment_method} • {detailTx.bill_status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Risk Level</span>
                <RiskBadge level={detailTx.risk_level} />
              </div>
              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">Description</div>
                <div className="font-medium text-slate-800">{detailTx.description}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSave}
        initialData={editingTx}
        saving={saving}
      />
    </div>
  );
}
