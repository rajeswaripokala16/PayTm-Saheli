import { AlertCircle, CheckCircle2, Info, ShieldCheck } from "lucide-react";

export function SaheliLogo({ size = "md" }) {
  const iconSize = size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const titleSize = size === "lg" ? "text-xl" : "text-lg";
  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-saheli-navy via-saheli-blue to-saheli-cyan flex items-center justify-center text-white shadow-sm`}
      >
        <ShieldCheck className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <div className={`${titleSize} font-extrabold tracking-tight text-saheli-navy`}>
          Paytm <span className="text-saheli-cyan">Saheli</span>
        </div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Trust • Voice • Inclusion
        </div>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-saheli-sky border-t-saheli-cyan" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="saheli-card p-8 text-center flex flex-col items-center justify-center gap-3">
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-saheli-sky text-saheli-navy flex items-center justify-center">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      {description && <p className="text-sm text-slate-500 max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function AlertBanner({ type = "info", message, onClose }) {
  if (!message) return null;
  const styles = {
    info: "bg-saheli-sky border-saheli-cyan/40 text-saheli-navy",
    success: "bg-emerald-50 border-emerald-200 text-emerald-800",
    warning: "bg-amber-50 border-amber-200 text-amber-800",
    error: "bg-rose-50 border-rose-200 text-rose-800",
  };
  const Icons = {
    info: Info,
    success: CheckCircle2,
    warning: AlertCircle,
    error: AlertCircle,
  };
  const Icon = Icons[type] || Info;

  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[type] || styles.info}`}>
      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
      <div className="flex-1">{message}</div>
      {onClose && (
        <button onClick={onClose} className="text-xs font-bold opacity-70 hover:opacity-100">
          ✕
        </button>
      )}
    </div>
  );
}

export function RiskBadge({ level, label }) {
  const styles = {
    High: "bg-rose-100 text-rose-700 border-rose-200",
    Medium: "bg-amber-100 text-amber-800 border-amber-200",
    Low: "bg-emerald-100 text-emerald-700 border-emerald-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[level] || styles.Low
      }`}
    >
      {label || level}
    </span>
  );
}

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}
