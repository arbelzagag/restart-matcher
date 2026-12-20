import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowDownUp, CalendarCheck, Check, Loader2, Search, SearchX, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination } from "@/components/Pagination";
import { adminLecturesArchive } from "@/lib/lectures-fns";
import { ARCHIVE_STATUS, kindsForArchive } from "@/lib/lectures";
import { DEFAULT_ARCHIVE } from "@/lib/lectures-prefs";
import { optionsOf } from "@/lib/enum-labels";
import { cn } from "@/lib/utils";
import LecturesList from "./LecturesList";

// גודל עמוד קבוע — 25 הרצאות. כל עמוד נטען מהשרת בנפרד (בלי מגבלת 500 ובלי לטעון את כל המאגר).
const PAGE_SIZE = 25;
const ALL = "all";
const REASONS = optionsOf("loss_reason");
const FORMATS = [
  { value: "all", label: "כל אופני ההרצאה" },
  { value: "physical", label: "פיזית" },
  { value: "virtual", label: "מקוונת" },
];
const SORTS = [
  { value: "desc", label: "מהחדשה לישנה" },
  { value: "asc", label: "מהישנה לחדשה" },
];

// ארכיון ההרצאות: התקיימו ובוטלו (״לא התקיימה״ נכללת בבוטלו), ובבחירה — גם מתוכננות.
// סינון מורחב: חיפוש (לקוח או נושא), מצב, טווח תאריכים, אופן ההרצאה, סיבת ביטול ומיון; המרצים — בסרגל העליון.
// כל שינוי במסנן מחזיר לעמוד 1. f — מסנני הארכיון (נשמרים במצב המסך); onChange(patch).
export default function LecturesArchive({ f, onChange, lecturerIds, nameOf, today, onOpen }) {
  const set = (patch) => onChange({ ...patch, page: patch.page ?? 1 });
  const topRef = useRef(null);

  // החיפוש נשלח לשרת רק אחרי הפסקה קצרה בהקלדה — לא בקשה על כל אות.
  const [text, setText] = useState(f.q);
  useEffect(() => setText(f.q), [f.q]);
  useEffect(() => {
    if (text === f.q) return undefined;
    const t = setTimeout(() => set({ q: text }), 350);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const request = {
    page: f.page,
    pageSize: PAGE_SIZE,
    kinds: kindsForArchive(f.status, f.includePlanned),
    lecturerIds,
    from: f.from || undefined,
    to: f.to || undefined,
    format: f.format,
    reasons: f.status === "cancelled" ? f.reasons : [],
    q: f.q.trim(),
    sort: f.sort,
  };
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["lectures", "archive", request],
    queryFn: () => adminLecturesArchive({ data: request }),
    placeholderData: keepPreviousData,
  });

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // עמוד שמור שכבר לא קיים (למשל אחרי שהתוצאות הצטמצמו) — חזרה לעמוד האחרון.
  useEffect(() => {
    if (data && f.page > pageCount) set({ page: pageCount });
  }, [data, pageCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = ["q", "status", "includePlanned", "from", "to", "format", "sort"].some((k) => f[k] !== DEFAULT_ARCHIVE[k]) || f.reasons.length > 0;
  const clear = () => onChange(DEFAULT_ARCHIVE);
  const goPage = (page) => {
    onChange({ page });
    topRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={topRef} className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-xl border border-board-line bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="חיפוש לקוח או נושא"
              aria-label="חיפוש בארכיון לפי לקוח או נושא"
              maxLength={100}
              className="h-9 w-full rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary sm:w-60"
            />
          </div>
          <Chips options={ARCHIVE_STATUS} value={f.status} onChange={(status) => set({ status, reasons: [] })} label="מצב ההרצאה" />
          {/* מתג ולא מצב נוסף: מוסיף את ההרצאות המתוכננות לכל בחירה. */}
          <button
            type="button"
            onClick={() => set({ includePlanned: !f.includePlanned })}
            aria-pressed={f.includePlanned}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              f.includePlanned ? "border-[#bfe3d1] bg-[#e7f5ee] text-[#166a4b]" : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <span
              aria-hidden="true"
              className={cn("flex h-4 w-4 items-center justify-center rounded border", f.includePlanned ? "border-[#1a7f5a] bg-[#1a7f5a] text-white" : "border-muted-foreground/50")}
            >
              {f.includePlanned && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            הצג גם מתוכננות
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <DateField label="מתאריך" value={f.from} max={f.to || undefined} onChange={(from) => set({ from })} />
          <DateField label="עד תאריך" value={f.to} min={f.from || undefined} onChange={(to) => set({ to })} />
          <Pick label="אופן ההרצאה" value={f.format} options={FORMATS} onChange={(format) => set({ format })} width="w-[160px]" />
          {/* סיבת ביטול קיימת רק בהרצאות שבוטלו — הבחירה מוצגת רק כשמסתכלים עליהן. */}
          {f.status === "cancelled" && (
            <Pick
              label="סיבת ביטול"
              value={f.reasons[0] || ALL}
              options={[{ value: ALL, label: "כל הסיבות" }, ...REASONS]}
              onChange={(v) => set({ reasons: v === ALL ? [] : [v] })}
              width="w-[200px]"
            />
          )}
          <Pick label="מיון" icon={ArrowDownUp} value={f.sort} options={SORTS} onChange={(sort) => set({ sort })} width="w-[170px]" />
          {filtered && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> ניקוי סינון
            </button>
          )}
        </div>
      </div>

      <p aria-live="polite" className="flex items-center gap-1.5 px-0.5 text-[13px] text-board-muted">
        {isLoading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" /> טוען את הארכיון…
          </>
        ) : isError ? (
          <>
            <AlertCircle className="h-3.5 w-3.5 text-signal-urgent" aria-hidden="true" /> לא הצלחנו לטעון את הארכיון.
            <button type="button" onClick={() => refetch()} className="font-semibold text-primary hover:underline">
              נסו שוב
            </button>
          </>
        ) : (
          <>
            <span className="font-bold text-board-ink">{total}</span> {total === 1 ? "הרצאה" : "הרצאות"}
            {pageCount > 1 && ` · עמוד ${f.page} מתוך ${pageCount}`}
            {isFetching && <Loader2 className="ms-1 h-3.5 w-3.5 animate-spin text-primary" aria-label="מעדכן" />}
          </>
        )}
      </p>

      {!isLoading && !isError && total === 0 ? (
        <div role="status" className="mx-auto mt-2 flex max-w-md flex-col items-center rounded-xl border border-board-line bg-card px-6 py-8 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-board-muted">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[16px] font-semibold text-board-ink">{filtered || lecturerIds.length ? "לא נמצאו הרצאות שמתאימות לסינון" : "עדיין אין הרצאות בארכיון"}</p>
          {filtered && (
            <button type="button" onClick={clear} className="btn-secondary mt-4 h-9 text-[13.5px]">
              <X className="h-4 w-4" aria-hidden="true" /> ניקוי סינון
            </button>
          )}
        </div>
      ) : data?.items?.length ? (
        <div className={cn("transition-opacity", isFetching && "opacity-60")}>
          <LecturesList items={data.items} nameOf={nameOf} today={today} onOpen={onOpen} />
          <Pagination page={f.page} pageCount={pageCount} pageSize={PAGE_SIZE} total={total} onPageChange={goPage} />
        </div>
      ) : null}
    </div>
  );
}

function Chips({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-0.5">
      {options.map(({ key, label: text, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            value === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {text}
        </button>
      ))}
    </div>
  );
}

// שדה תאריך עם תווית גלויה — שדה התאריך המובנה של הדפדפן: נגיש למקלדת ולקורא מסך, ונוח במובייל.
function DateField({ label, value, min, max, onChange }) {
  return (
    <label className="flex flex-col gap-0.5">
      <span className="text-[11.5px] font-semibold text-board-muted">{label}</span>
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg border border-border bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
      />
    </label>
  );
}

function Pick({ label, value, options, onChange, width, icon: Icon }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11.5px] font-semibold text-board-muted">{label}</span>
      <Select value={value} onValueChange={onChange} dir="rtl">
        <SelectTrigger aria-label={label} className={cn("h-9 rounded-lg border-border bg-card text-[13px] font-semibold", width)}>
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-[13px]">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
