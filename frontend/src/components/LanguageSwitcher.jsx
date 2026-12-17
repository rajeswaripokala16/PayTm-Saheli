import { Globe } from "lucide-react";
import { LANGUAGES } from "../translations";
import { useTranslation } from "../context/LanguageContext";

export default function LanguageSwitcher({ compact = false }) {
  const { language, setLanguage } = useTranslation();

  return (
    <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-sm">
      <Globe className="h-4 w-4 text-saheli-cyan shrink-0" />
      <select
        aria-label="Select Language"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="bg-transparent text-xs font-semibold text-saheli-navy focus:outline-none cursor-pointer"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {compact ? lang.native : `${lang.native} (${lang.label})`}
          </option>
        ))}
      </select>
    </div>
  );
}
