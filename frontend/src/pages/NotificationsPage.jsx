import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsAPI } from "../services/api";
import { useTranslation } from "../context/LanguageContext";
import { AlertBanner, EmptyState, LoadingSpinner } from "../components/UIPrimitives";

export default function NotificationsPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.list();
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const markAll = async () => {
    try {
      await notificationsAPI.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      setError("Could not mark notifications as read.");
    }
  };

  if (loading) return <LoadingSpinner label={t.common.loading} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-saheli-navy">{t.nav.notifications}</h1>
          <p className="text-sm text-slate-500">
            Security alerts, bill reminders, savings updates, and support messages.
          </p>
        </div>
        {items.some((n) => !n.is_read) && (
          <button onClick={markAll} className="saheli-btn-outline text-xs">
            <CheckCheck className="h-4 w-4 text-emerald-600" />
            Mark All Read
          </button>
        )}
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError("")} />}

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Important alerts and reminders will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`saheli-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? "border-l-4 border-l-saheli-cyan bg-saheli-sky/25" : "opacity-85"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-saheli-navy">{n.title}</span>
                  {!n.is_read && (
                    <span className="rounded-full bg-saheli-cyan px-2 py-0.5 text-[10px] font-bold text-saheli-navy">
                      NEW
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.action_url && (
                  <Link to={n.action_url} className="saheli-btn-outline py-1.5 px-3 text-xs">
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="saheli-btn-primary py-1.5 px-3 text-xs"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
