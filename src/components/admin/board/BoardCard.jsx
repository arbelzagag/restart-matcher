import { Link } from "@tanstack/react-router";
import { AlertTriangle, Calendar, ArrowLeft } from "lucide-react";
import { nextActionOf } from "@/lib/next-action";
import AnswerDots from "./AnswerDots";

const fmt = (d) => (d ? d.split("-").reverse().slice(0, 2).join("/") : "");

// כרטיס פנייה קומפקטי: שם, נושא, מועד, שורת מצב אחת ופעולה ראשית אחת.
export default function BoardCard({ o, urgent, onOpen, history }) {
  const next = history ? null : nextActionOf(o);
  const risk = o.assignmentAtRisk;
  const Icon = next?.icon || ArrowLeft;
  const status = risk ? "המרצה עדכן שאינו יכול · שיבוץ בסיכון" : next ? (next.needsNir ? next.desc : next.waiting) : "ההרצאה התקיימה";

  return (
    <div
      onClick={onOpen}
      className={`group relative cursor-pointer rounded-xl border bg-card p-3 transition-all hover:-translate-y-px hover:shadow-[0_6px_18px_rgba(18,54,59,.09)] ${
        risk ? "border-amber-300 border-s-[3px] border-s-amber-500" : "border-border hover:border-primary/40"
      } ${history ? "opacity-75" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          to="/inquiries/$id"
          params={{ id: o.id }}
          onClick={(e) => e.stopPropagation()}
          className="min-w-0 truncate text-[14px] font-bold leading-tight text-foreground hover:text-primary"
        >
          {o.org || o.contact || "פנייה"}
        </Link>
        {o.date && (
          <span className={`inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold ${urgent ? "text-red-700" : "text-muted-foreground"}`}>
            <Calendar className="h-3 w-3" />
            {fmt(o.date)}
          </span>
        )}
      </div>
      {o.topic && <div className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{o.topic}</div>}
      {o.contactReview && (
        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
          <AlertTriangle className="h-3 w-3" />
          לבדוק איש קשר
        </span>
      )}
      <div className={`mt-2 flex items-center gap-1.5 text-[12px] font-semibold ${risk ? "text-amber-700" : next?.needsNir ? "text-foreground" : "text-muted-foreground"}`}>
        {risk && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
        <span className="line-clamp-1">{status}</span>
      </div>
      {(o.status === "ממתין לתשובות" || o.status === "מרצה נבחר") && <div className="mt-1.5"><AnswerDots answers={o.answers} /></div>}
      {next && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(); }}
          className={`mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
            risk ? "bg-amber-500 text-white hover:bg-amber-600" : next.needsNir ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "bg-accent text-accent-foreground hover:bg-accent/70"
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
          {risk ? "טפל בשיבוץ" : next.action}
        </button>
      )}
    </div>
  );
}