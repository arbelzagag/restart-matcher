import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PRESETS, COMPARE_OPTIONS } from "@/lib/reports";

// בחירת תקופה בכפתור אחד: בחירה מהירה, או תאריכים חופשיים. החצים עוברים לתקופה הקודמת / הבאה.
export default function PeriodPicker({ label, period, preset, compare, yearStart, canShift, onPreset, onCustom, onShift, onCompare, onYearStart }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(period.start);
  const [to, setTo] = useState(period.end);
  useEffect(() => {
    if (open) {
      setFrom(period.unit === "all" ? "" : period.start);
      setTo(period.unit === "all" ? "" : period.end);
    }
  }, [open, period]);

  const btn = "inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card text-[15px] font-semibold text-foreground transition-colors hover:border-primary/50 disabled:opacity-40";
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" className={`${btn} w-11`} aria-label="התקופה הקודמת" disabled={!canShift} onClick={() => onShift(-1)}>
        <ChevronRight className="h-5 w-5" />
      </button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className={`${btn} min-w-[220px] justify-between gap-3 px-4`}>
            <span className="truncate">
              {label.title}
              {label.range && <span className="font-normal text-muted-foreground"> · {label.range}</span>}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent dir="rtl" align="start" className="w-[min(560px,calc(100vw-24px))] p-0">
          <div className="flex flex-col sm:flex-row">
            <div className="flex flex-row flex-wrap gap-1 border-b border-border p-2 sm:w-[190px] sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-l">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { onPreset(p.id); setOpen(false); }}
                  className={`rounded-lg px-3 py-2 text-right text-[15px] font-semibold transition-colors ${preset === p.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <form
              className="flex flex-1 flex-col gap-4 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (from && to) { onCustom(from, to); setOpen(false); }
              }}
            >
              <p className="text-[15px] font-bold">או בחרי תאריכים</p>
              <div className="flex gap-2">
                <label className="flex flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
                  מתאריך
                  <input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-2 text-[15px] text-foreground" />
                </label>
                <label className="flex flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
                  עד תאריך
                  <input type="date" required value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-2 text-[15px] text-foreground" />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                להשוות ל־
                <select value={compare} onChange={(e) => onCompare(e.target.value)} className="h-10 rounded-lg border border-border bg-background px-2 text-[15px] text-foreground">
                  {COMPARE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                השנה מתחילה ב־
                <select value={yearStart} onChange={(e) => onYearStart(Number(e.target.value))} className="h-10 rounded-lg border border-border bg-background px-2 text-[15px] text-foreground">
                  <option value={1}>ינואר</option>
                  <option value={9}>ספטמבר (כמו שנת הלימודים)</option>
                </select>
              </label>
              <button type="submit" className="h-10 self-start rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90">הצגת התאריכים</button>
            </form>
          </div>
        </PopoverContent>
      </Popover>
      <button type="button" className={`${btn} w-11`} aria-label="התקופה הבאה" disabled={!canShift} onClick={() => onShift(1)}>
        <ChevronLeft className="h-5 w-5" />
      </button>
    </div>
  );
}
