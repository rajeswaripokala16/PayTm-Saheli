import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeIndianRupee,
  Bot,
  Globe,
  Mic,
  PiggyBank,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { SaheliLogo } from "../components/UIPrimitives";

export default function LandingPage() {
  const { t } = useTranslation();

  const pillars = [
    {
      icon: ShieldCheck,
      title: "1. Trust as a Product Feature",
      desc: "Proactive anomaly alerts explain suspicious transactions in plain language and guide grievance reporting before confusion turns into loss.",
    },
    {
      icon: Mic,
      title: "2. Conversations, Not Screens",
      desc: "Ask questions by voice or chat in Telugu, Hindi, Tamil, or English. Get clear answers grounded in your real business ledger.",
    },
    {
      icon: Sparkles,
      title: "3. Built for Women Entrepreneurs",
      desc: "A unified bundle across daily cash-flow tracking, smart savings targets, credit-readiness education, and insurance awareness.",
    },
  ];

  const modules = [
    { icon: Bot, title: "Voice & Chat AI Saheli", desc: "Multilingual Q&A grounded in your actual records" },
    { icon: ShieldCheck, title: "Fraud & Risk Awareness", desc: "Flags unusually large or repeated debits with clear reasons" },
    { icon: PiggyBank, title: "Smart Savings Planner", desc: "Personalized monthly & weekly savings goals" },
    { icon: BadgeIndianRupee, title: "Credit Readiness Guide", desc: "Transparent cash-flow indicators & document checklist" },
    { icon: ShieldPlus, title: "Insurance Discovery", desc: "Understand health, shop, and asset protection plans" },
    { icon: Globe, title: "4 Indian Languages", desc: "English, తెలుగు, हिन्दी & தமிழ் across UI and voice" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-saheli-ice to-white flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-100 bg-white/85 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <SaheliLogo />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link to="/login" className="saheli-btn-outline hidden sm:inline-flex">
              {t.nav.login}
            </Link>
            <Link to="/register" className="saheli-btn-primary">
              {t.nav.register}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-saheli-sky px-3.5 py-1.5 text-xs font-bold text-saheli-navy border border-saheli-cyan/30">
            <Sparkles className="h-3.5 w-3.5 text-saheli-cyan" />
            Cross-Cutting Plays • Women Micro-Entrepreneurs Prototype
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-saheli-navy leading-tight">
            {t.tagline}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
            {t.subtitle}. Manage everyday shop income & expenses, spot unusual transactions early,
            plan savings goals, and understand credit & insurance through simple voice and chat conversations.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/login" className="saheli-btn-primary px-6 py-3 text-base">
              Try Live Demo Accounts
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/register" className="saheli-btn-cyan px-6 py-3 text-base">
              Create Entrepreneur Account
            </Link>
          </div>

          <p className="text-xs text-slate-500 border-l-2 border-saheli-cyan pl-3">
            {t.common.demoBanner}
          </p>
        </div>

        {/* Interactive Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-gradient-to-br from-saheli-navy to-saheli-blue p-6 text-white shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-saheli-cyan">
                Sample Saheli Conversation
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                EN • తె • हि • த
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="rounded-2xl rounded-tr-sm bg-white/15 p-3.5 ml-6">
                “How much did I spend this month and how can I save ₹5,000?”
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-white text-slate-800 p-4 mr-4 shadow-md space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-saheli-navy">
                  <Bot className="h-4 w-4 text-saheli-cyan" />
                  Paytm Saheli (Verified DB Facts)
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Your recorded income is <strong>₹41,900</strong> and regular expenses are{" "}
                  <strong>₹16,400</strong>. One flagged <strong>₹25,000</strong> transfer needs your review.
                  Setting aside <strong>₹5,000/month</strong> (₹1,250/week) fits your cash flow!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-center">
              <div className="rounded-xl bg-white/10 p-2.5">
                <div className="text-lg font-bold">4</div>
                <div className="text-[10px] text-white/80">Languages</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <div className="text-lg font-bold">10+</div>
                <div className="text-[10px] text-white/80">BFSI Modules</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <div className="text-lg font-bold">Voice</div>
                <div className="text-[10px] text-white/80">Mic & Audio</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="bg-white border-y border-slate-100 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-3 gap-6">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="saheli-card p-6 bg-saheli-ice/50">
                  <div className="h-11 w-11 rounded-xl bg-saheli-navy text-white flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-saheli-navy mb-2">{p.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bundle Modules */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 flex-1">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-extrabold text-saheli-navy">
            Complete BFSI Companion Bundle
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Designed for boutique owners, kirana shops, home caterers, and micro-merchants.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="saheli-card p-5 flex items-start gap-4">
                <div className="h-10 w-10 rounded-xl bg-saheli-sky text-saheli-navy flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{m.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 px-4">
        Paytm Saheli • Hackathon Educational Prototype • Original Identity for Women Entrepreneurs
      </footer>
    </div>
  );
}
