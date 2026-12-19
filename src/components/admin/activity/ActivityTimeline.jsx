import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Banknote, CalendarClock, ChevronDown, FileText, Flag, GraduationCap, MessageCircle, UserRound } from "lucide-react";
import { CATEGORIES } from "@/lib/activity-category";
import { cn } from "@/lib/utils";

// סוג הפעולה: אייקון וצבע. כך רואים במבט אחד מה קרה — שלב, מרצה, מחיר, מועד או לקוח.
const STYLE = {
  stage: { icon: Flag, dot: "bg-primary text-primary-foreground" },
  lecturer: { icon: GraduationCap, dot: "bg-board-match text-white" },
  price: { icon: Banknote, dot: "bg-amber-600 text-white" },
  schedule: { icon: CalendarClock, dot: "bg-board-sales text-white" },
  contact: { icon: MessageCircle, dot: "bg-board-ops text-white" },
  client: { icon: UserRound, dot: "bg-muted text-muted-foreground" },
  details: { icon: FileText, dot: "bg-muted text-muted-foreground" },
};

const dayKey = (at) => new Date(at).toDateString();
const time = (at) => new Date(at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });

// כותרת יום: ״היום״, ״אתמול״, או יום ותאריך.
export function dayLabel(at, now = new Date()) {
  const d = new Date(at);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "היום";
  if (d.toDateString() === yesterday.toDateString()) return "אתמול";
  return d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" });
}

function Event({ row, showInquiry }) {
  const [open, setOpen] = useState(false);
  const style = STYLE[row.category] || STYLE.details;
  const Icon = style.icon;
  return (
    <li className="relative pb-4 pr-10 last:pb-1">
      <span className={cn("absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-card", style.dot)} title={CATEGORIES[row.category]?.label}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <p className="text-[14px] font-semibold leading-snug text-foreground">{row.summary}</p>
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        <bdi className="tabular-nums">{time(row.at)}</bdi> · {row.who}
        {showInquiry && row.opportunityId && (
          <>
            {" · "}
            <Link to="/inquiries/$id" params={{ id: row.opportunityId }} className="font-semibold text-primary hover:underline">
              {row.opportunityTitle || "פנייה"}
            </Link>
          </>
        )}
      </p>
      {row.changes.length > 0 && !(row.changes.length === 1 && row.summary.includes(row.changes[0].split(": ").slice(1).join(": "))) && (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
            {open ? "הסתרת הפירוט" : "מה השתנה"}
            <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} aria-hidden="true" />
          </button>
          {open && (
            <ul className="mt-1.5 space-y-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px] text-foreground">
              {row.changes.map((c) => <li key={c}>{c}</li>)}
            </ul>
          )}
        </>
      )}
    </li>
  );
}

// ציר זמן מקובץ לפי ימים, מהחדש לישן. שינויים טכניים קטנים מוסתרים, עם אפשרות להציג אותם.
export default function ActivityTimeline({ rows, showInquiry = false, empty = "עוד אין פעולות ביומן" }) {
  const [showQuiet, setShowQuiet] = useState(false);
  const quietCount = rows.filter((r) => r.quiet).length;
  const days = useMemo(() => {
    const out = [];
    for (const r of rows.filter((x) => showQuiet || !x.quiet)) {
      const key = dayKey(r.at);
      if (out.at(-1)?.key !== key) out.push({ key, at: r.at, rows: [] });
      out.at(-1).rows.push(r);
    }
    return out;
  }, [rows, showQuiet]);

  return (
    <div className="py-2">
      {days.length === 0 && <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>}
      {days.map((d) => (
        <section key={d.key} className="mb-2">
          <h3 className="sticky top-0 z-[1] mb-2 bg-card py-1 text-[12.5px] font-bold text-muted-foreground">{dayLabel(d.at)}</h3>
          <ol className="relative before:absolute before:bottom-2 before:right-[13px] before:top-2 before:w-px before:bg-border">
            {d.rows.map((r) => <Event key={r.id} row={r} showInquiry={showInquiry} />)}
          </ol>
        </section>
      ))}
      {quietCount > 0 && (
        <button type="button" onClick={() => setShowQuiet((v) => !v)} className="mt-1 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
          {showQuiet ? "הסתרת שינויים טכניים" : `הצגת שינויים טכניים (${quietCount})`}
        </button>
      )}
    </div>
  );
}
