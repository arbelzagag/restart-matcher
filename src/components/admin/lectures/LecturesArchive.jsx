import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowDownUp, BadgeCheck, Loader2, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination } from "@/components/Pagination";
import { adminLecturesArchive } from "@/lib/lectures-fns";
import { CLOSE_GROUPS, lossOptions } from "@/lib/close-reasons";
import { DEFAULT_FILTERS } from "@/lib/lectures-prefs";
import { cn } from "@/lib/utils";
import LecturesList from "./LecturesList";

// גודל עמוד קבוע — 25 הרצאות. כל עמוד נטען מהשרת בנפרד (בלי מגבלת 500 ובלי לטעון את כל המאגר).
const PAGE_SIZE = 25;
const ALL = "all";
// מסננים שמאחורי הכפתור ״עוד סינון״.
const PANEL = ["from", "to", "format", "sort"];
const FORMATS = [
  { value: "all", label: "כל אופני ההרצאה" },
  { value: "physical", label: "פיזית" },
  { value: "virtual", label: "מקוונת" },
];
const SORTS = [
  { value: "desc", label: "מהחדשה לישנה" },
  { value: "asc", label: "מהישנה לחדשה" },
];

// לשונית ״התקיימו״ או ״לא יצאו לפועל״ (tab: held / fallen). חיפוש גלוי תמיד; ב״לא יצאו לפועל״ גם ״למה נפלה״ — בחירה אחת לכל הסיווגים.
// תאריכים, אופן ומיון — מאחורי ״עוד סינון״, כדי שהמסך יישאר נקי. המרצים — בסרגל העליון.
// כל שינוי במסנן מחזיר לעמוד 1. f — המסננים (נשמרים במצב המסך); onChange(patch).
export default function LecturesArchive({ tab, f, onChange, lecturerIds, nameOf, today, onOpen }) {
  const fallen = tab === "fallen";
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

  const completed = !fallen && f.completed;
  const active = PANEL.filter((k) => f[k] !== DEFAULT_FILTERS[k]).length;
  const [open, setOpen] = useState(active > 0);
  const request = {
    tab,
    page: f.page,
    pageSize: PAGE_SIZE,
    lecturerIds,
    from: f.from || undefined,
    to: f.to || undefined,
    format: f.format,
    group: fallen ? f.group : ALL,
    reason: fallen ? f.reason : ALL,
    q: f.q.trim(),
    sort: f.sort,
    completed,
  };
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["lectures", "list", request],
    queryFn: () => adminLecturesArchive({ data: request }),
    placeholderData: keepPreviousData,
  });

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // עמוד שמור שכבר לא קיים (למשל אחרי שהתוצאות הצטמצמו) — חזרה לעמוד האחרון.
  useEffect(() => {
    if (data && f.page > pageCount) set({ page: pageCount });
  }, [data, pageCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = active > 0 || !!f.q || completed || f.group !== ALL || f.reason !== ALL;
  const noun = fallen ? { one: "פנייה", many: "פניות" } : { one: "הרצאה", many: "הרצאות" };
  const clear = () => onChange(DEFAULT_FILTERS);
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
              placeholder="חיפוש לקוח, נושא או מספר פנייה"
              aria-label="חיפוש לפי לקוח, נושא או מספר פנייה"
              maxLength={100}
              className="h-9 w-full rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary sm:w-72"
            />
          </div>
          {fallen && <ReasonPick group={f.group} reason={f.reason} onChange={set} />}
          {/* ״הושלמו״ — רק מה שהלקוח שילם עליו או שהטיפול בו הסתיים; משם אפשר להחזיר ללוח. */}
          {!fallen && (
            <button
              type="button"
              onClick={() => set({ completed: !f.completed })}
              aria-pressed={completed}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                completed ? "border-[#bfe3d1] bg-[#e7f5ee] text-[#166a4b]" : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> הושלמו
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="lectures-filters"
            className={cn(
              "ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              active ? "text-primary" : "text-muted-foreground"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            עוד סינון{active ? ` (${active})` : ""}
          </button>
        </div>

        <div id="lectures-filters" className={cn("flex-wrap items-end gap-2", open ? "flex" : "hidden")}>
          <DateField label="מתאריך" value={f.from} max={f.to || undefined} onChange={(from) => set({ from })} />
          <DateField label="עד תאריך" value={f.to} min={f.from || undefined} onChange={(to) => set({ to })} />
          <Pick label="אופן ההרצאה" value={f.format} options={FORMATS} onChange={(format) => set({ format })} width="w-[160px]" />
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
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" /> טוען…
          </>
        ) : isError ? (
          <>
            <AlertCircle className="h-3.5 w-3.5 text-signal-urgent" aria-hidden="true" /> לא הצלחנו לטעון את הרשימה.
            <button type="button" onClick={() => refetch()} className="font-semibold text-primary hover:underline">
              נסו שוב
            </button>
          </>
        ) : (
          <>
            <span className="font-bold text-board-ink">{total}</span> {total === 1 ? noun.one : noun.many}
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
          <p className="mt-3 text-[16px] font-semibold text-board-ink">{filtered || lecturerIds.length ? `לא נמצאו ${noun.many} שמתאימות לסינון` : fallen ? "אין פניות שנפלו" : "עדיין אין הרצאות שהתקיימו"}</p>
          {filtered && (
            <button type="button" onClick={clear} className="btn-secondary mt-4 h-9 text-[13.5px]">
              <X className="h-4 w-4" aria-hidden="true" /> ניקוי סינון
            </button>
          )}
        </div>
      ) : data?.items?.length ? (
        <div className={cn("transition-opacity", isFetching && "opacity-60")}>
          <LecturesList items={data.items} completedView={completed} nameOf={nameOf} today={today} onOpen={onOpen} noun={noun} reason={f.reason} onReason={(reason) => set({ group: ALL, reason: reason === f.reason ? ALL : reason })} />
          <Pagination page={f.page} pageCount={pageCount} pageSize={PAGE_SIZE} total={total} onPageChange={goPage} />
        </div>
      ) : null}
    </div>
  );
}

// ״למה נפלה״: כל הסיווגים בבחירה אחת — קבוצה שלמה (g:client) או סיבה אחת בתוכה.
function ReasonPick({ group, reason, onChange }) {
  const value = reason !== ALL ? reason : group !== ALL ? `g:${group}` : ALL;
  const pick = (v) => onChange(v.startsWith("g:") ? { group: v.slice(2), reason: ALL } : { group: ALL, reason: v });
  return (
    <Select value={value} onValueChange={pick} dir="rtl">
      <SelectTrigger aria-label="למה נפלה" className={cn("h-9 w-full rounded-lg bg-card text-[13.5px] sm:w-[250px]", value !== ALL && "border-primary font-semibold")}>
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="me-1 text-muted-foreground">למה נפלה:</span>
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent dir="rtl" className="max-h-[min(34rem,var(--radix-select-content-available-height))]">
        <SelectItem value={ALL}>כל הסיבות</SelectItem>
        {CLOSE_GROUPS.map((g) => (
          <SelectGroup key={g.key}>
            <SelectLabel className="text-[12px] text-muted-foreground">{g.label}</SelectLabel>
            {g.reasons.length > 1 && <SelectItem value={`g:${g.key}`}>{g.key === "client" ? "כל הסיבות של הלקוח" : "כל הסיבות אצלנו"}</SelectItem>}
            {lossOptions(g).map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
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