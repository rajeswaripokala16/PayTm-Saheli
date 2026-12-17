import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "../context/LanguageContext";

const CATEGORIES = [
  "Sales",
  "Inventory",
  "Transportation",
  "Electricity",
  "Rent",
  "Food",
  "Marketing",
  "Other",
];

export default function TransactionModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  defaultType = "expense",
  saving = false,
}) {
  const { t, translateCategory } = useTranslation();
  const [form, setForm] = useState({
    type: defaultType,
    amount: "",
    category: "",
    description: "",
    merchant_or_party: "",
    payment_method: "UPI",
    transaction_date: new Date().toISOString().slice(0, 16),
    is_recurring_bill: false,
    bill_status: "Paid",
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        type: initialData.type || "expense",
        amount: String(initialData.amount || ""),
        category: initialData.category || "",
        description: initialData.description || "",
        merchant_or_party: initialData.merchant_or_party || "",
        payment_method: initialData.payment_method || "UPI",
        transaction_date: initialData.transaction_date
          ? initialData.transaction_date.slice(0, 16)
          : new Date().toISOString().slice(0, 16),
        is_recurring_bill: Boolean(initialData.is_recurring_bill),
        bill_status: initialData.bill_status || "Paid",
      });
    } else {
      setForm({
        type: defaultType,
        amount: "",
        category: "",
        description: "",
        merchant_or_party: "",
        payment_method: "UPI",
        transaction_date: new Date().toISOString().slice(0, 16),
        is_recurring_bill: false,
        bill_status: "Paid",
      });
    }
  }, [initialData, defaultType, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      amount: parseFloat(form.amount),
      category: form.category || undefined,
      transaction_date: form.transaction_date
        ? new Date(form.transaction_date).toISOString()
        : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div className="saheli-card w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-saheli-navy">
            {initialData ? `${t.common.edit} Transaction` : form.type === "income" ? t.common.addIncome : t.common.addExpense}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {["income", "expense"].map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: tp }))}
                className={`rounded-xl py-2 text-sm font-semibold border transition ${
                  form.type === tp
                    ? tp === "income"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-saheli-navy text-white border-saheli-navy"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tp === "income" ? t.common.income : t.common.expense}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.common.amount} *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="saheli-input"
                placeholder="e.g. 2500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.common.category} (Auto if blank)
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="saheli-input"
              >
                <option value="">Auto-Categorize</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.common.description} *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="saheli-input"
              placeholder="e.g. Silk fabric restock / Saree stitching order"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.common.party}
              </label>
              <input
                type="text"
                value={form.merchant_or_party}
                onChange={(e) => setForm((f) => ({ ...f, merchant_or_party: e.target.value }))}
                className="saheli-input"
                placeholder="e.g. Wholesale Mart / Customer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.common.paymentMethod}
              </label>
              <select
                value={form.payment_method}
                onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value }))}
                className="saheli-input"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.common.date}
              </label>
              <input
                type="datetime-local"
                value={form.transaction_date}
                onChange={(e) => setForm((f) => ({ ...f, transaction_date: e.target.value }))}
                className="saheli-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Bill Status
              </label>
              <select
                value={form.bill_status}
                onChange={(e) => setForm((f) => ({ ...f, bill_status: e.target.value }))}
                className="saheli-input"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={form.is_recurring_bill}
              onChange={(e) => setForm((f) => ({ ...f, is_recurring_bill: e.target.checked }))}
              className="rounded border-slate-300"
            />
            Mark as recurring monthly bill / reminder
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="saheli-btn-outline">
              {t.common.cancel}
            </button>
            <button type="submit" disabled={saving} className="saheli-btn-primary">
              {saving ? t.common.loading : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
