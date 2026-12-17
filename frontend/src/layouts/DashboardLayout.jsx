import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  BadgeIndianRupee,
  Bell,
  Bot,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Settings,
  ShieldAlert,
  ShieldPlus,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { SaheliLogo } from "../components/UIPrimitives";

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { to: "/assistant", label: t.nav.assistant, icon: Bot, highlight: true },
    { to: "/transactions", label: t.nav.transactions, icon: ArrowLeftRight },
    { to: "/income-expenses", label: t.nav.incomeExpenses, icon: TrendingUp },
    { to: "/savings", label: t.nav.savings, icon: PiggyBank },
    { to: "/credit-readiness", label: t.nav.credit, icon: BadgeIndianRupee },
    { to: "/insurance", label: t.nav.insurance, icon: ShieldPlus },
    { to: "/fraud-alerts", label: t.nav.fraud, icon: ShieldAlert },
    { to: "/grievance", label: t.nav.grievance, icon: FileWarning },
    { to: "/notifications", label: t.nav.notifications, icon: Bell },
    { to: "/profile", label: t.nav.profile, icon: User },
    { to: "/settings", label: t.nav.settings, icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderLinks = (onClick) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClick}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-saheli-navy text-white shadow-sm"
                  : item.highlight
                  ? "bg-saheli-sky text-saheli-navy hover:bg-saheli-cyan/20 font-semibold"
                  : "text-slate-600 hover:bg-slate-100 hover:text-saheli-navy"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-saheli-ice">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 px-4 py-5">
        <div className="px-1 mb-5">
          <SaheliLogo />
        </div>

        <div className="mb-4 rounded-xl bg-saheli-ice border border-saheli-sky p-3">
          <div className="text-xs font-semibold text-saheli-navy truncate">
            {user?.profile?.business_name || user?.full_name}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {user?.profile?.business_category} • {user?.profile?.business_location}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">{renderLinks()}</div>

        <button
          onClick={handleLogout}
          className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
        >
          <LogOut className="h-4 w-4" />
          <span>{t.nav.logout}</span>
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <SaheliLogo />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderLinks(() => setMobileOpen(false))}
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0 pb-20 lg:pb-6">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/70 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <SaheliLogo />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-medium text-slate-500">{t.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher compact />
            <NavLink
              to="/notifications"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:text-saheli-navy hover:bg-slate-50"
              title={t.nav.notifications}
            >
              <Bell className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-saheli-sky px-3 py-1.5 text-xs font-semibold text-saheli-navy"
            >
              <User className="h-3.5 w-3.5" />
              <span className="max-w-[120px] truncate">{user?.full_name}</span>
            </NavLink>
          </div>
        </header>

        {/* Demo Transparency Bar */}
        <div className="bg-saheli-navy text-white/90 text-[11px] px-4 sm:px-6 py-1.5 text-center font-medium">
          {t.common.demoBanner}
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-slate-200 grid grid-cols-5 py-1.5 px-1">
        {[
          { to: "/dashboard", icon: LayoutDashboard, label: t.nav.dashboard },
          { to: "/assistant", icon: Bot, label: "Saheli" },
          { to: "/income-expenses", icon: TrendingUp, label: t.nav.incomeExpenses },
          { to: "/fraud-alerts", icon: ShieldAlert, label: "Trust" },
          { to: "/savings", icon: PiggyBank, label: t.nav.savings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[10px] font-semibold ${
                  isActive ? "text-saheli-navy bg-saheli-sky/70" : "text-slate-500"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[60px]">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
