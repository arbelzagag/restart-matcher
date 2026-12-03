import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MapPin, PenLine } from "lucide-react";
import { suggestAddresses } from "@/lib/contact-form-fns";

const newToken = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2));

// שדה כתובת עם הצעות מ-Google Maps בזמן הקלדה. אפשר תמיד להשאיר טקסט חופשי.
// value: טקסט הכתובת · onPick({ placeId, sessionToken }) כשנבחרה הצעה, onPick(null) בהקלדה ידנית.
export default function AddressAutocomplete({ id, value, onChange, onPick, invalid, picked }) {
  const suggest = useServerFn(suggestAddresses);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const token = useRef(null);
  const skip = useRef(false);

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    const q = String(value || "").trim();
    if (q.length < 2) { setItems([]); return; }
    const t = setTimeout(async () => {
      token.current = token.current || newToken();
      setLoading(true);
      const res = await suggest({ data: { input: q, sessionToken: token.current } }).catch(() => ({ suggestions: [] }));
      setLoading(false);
      setItems(res.suggestions || []);
      setActive(-1);
    }, 350);
    return () => clearTimeout(t);
  }, [value]);

  const choose = (s) => {
    skip.current = true;
    onChange(s.text);
    onPick({ placeId: s.placeId, sessionToken: token.current });
    token.current = null;
    setOpen(false);
  };

  const onKey = (e) => {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(items[active]); }
    else if (e.key === "Escape") setOpen(false);
  };

  const showList = open && String(value || "").trim().length >= 2;

  return (
    <div className="relative">
      <MapPin className={`pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 ${picked ? "text-primary" : "text-muted-foreground"}`} />
      <input id={id} value={value} autoComplete="off" role="combobox" aria-expanded={showList} aria-autocomplete="list"
        placeholder="עיר, רחוב ומספר, או שם המקום"
        onChange={(e) => { onChange(e.target.value); onPick(null); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKey}
        className={`w-full rounded-xl border bg-card py-3 pe-10 ps-11 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${invalid ? "border-destructive" : "border-border"}`} />
      {loading && <Loader2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      {showList && (items.length > 0 || !loading) && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          {items.map((s, i) => (
            <li key={s.placeId} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)}
                className={`flex w-full items-start gap-3 px-4 py-2.5 text-right transition-colors ${i === active ? "bg-accent" : "hover:bg-muted"}`}>
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-foreground">{s.main}</span>
                  {s.secondary && <span className="block truncate text-[13px] text-muted-foreground">{s.secondary}</span>}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}
              className="flex w-full items-center gap-3 border-t border-border bg-muted/40 px-4 py-2.5 text-right text-[14px] text-muted-foreground hover:bg-muted">
              <PenLine className="h-4 w-4 shrink-0" />
              {items.length ? "הכתובת לא ברשימה? להשאיר כפי שהקלדתי" : "לא נמצאו הצעות. אפשר להשאיר את הכתובת כפי שהקלדתם"}
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}