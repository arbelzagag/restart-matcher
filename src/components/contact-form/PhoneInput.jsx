import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PHONE_COUNTRIES, DEFAULT_COUNTRY, parsePhone, buildPhone } from "@/lib/phone-countries";

// שדה טלפון: בחירת קידומת מדינה + ספרות בלבד. הערך נשמר בפורמט בינלאומי (+972501234567).
export default function PhoneInput({ id, value, onChange, invalid, aria }) {
  const parsed = parsePhone(value);
  const [iso, setIso] = useState((parsed.country || DEFAULT_COUNTRY).iso);
  const country = PHONE_COUNTRIES.find((c) => c.iso === iso) || DEFAULT_COUNTRY;
  const [national, setNational] = useState(parsed.national);

  useEffect(() => { if (!value) setNational(""); }, [value]);

  const update = (c, n) => onChange(buildPhone(c, n));
  const border = invalid ? "border-destructive" : "border-border";

  return (
    <div dir="ltr" className={`flex overflow-hidden rounded-xl border bg-card transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 ${border}`}>
      <label className="relative flex shrink-0 items-center gap-1.5 border-r border-border bg-muted/40 pl-3 pr-7 text-[15px] font-semibold text-foreground">
        <span aria-hidden className="text-[18px] leading-none">{country.flag}</span>
        <span>+{country.code}</span>
        <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-muted-foreground" />
        <select aria-label="קידומת מדינה" value={iso} onChange={(e) => { const c = PHONE_COUNTRIES.find((x) => x.iso === e.target.value); setIso(c.iso); update(c, national); }}
          className="absolute inset-0 cursor-pointer opacity-0" dir="rtl">
          {PHONE_COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{c.flag} {c.name} (+{c.code})</option>)}
        </select>
      </label>
      <input id={id} {...aria} type="tel" inputMode="numeric" autoComplete="tel-national" value={national} placeholder={country.example}
        onChange={(e) => { const n = e.target.value.replace(/\D/g, "").slice(0, country.max + 1); setNational(n); update(country, n); }}
        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[16px] tracking-wide text-foreground placeholder:text-muted-foreground/50 focus:outline-none" />
    </div>
  );
}