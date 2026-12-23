import { topicText } from "@/lib/topic-label";
import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarCheck, CalendarClock, MapPin, Users, Wallet } from "lucide-react";
import { FORMATS } from "@/lib/inquiry";
import LecturerThumb from "./LecturerThumb";
import LectureSummaryRow from "./LectureSummaryRow";
import SummaryItem from "./SummaryItem";
import CorrectLecturer from "./CorrectLecturer";

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const NONE = <span className="font-medium text-muted-foreground">לא צוין</span>;

// פרטי ההרצאה שהתקיימה — אזור סיכום אחד במשפחת התפעול והביצוע (ירוק), לצפייה ולתיעוד.
// רק נתונים שקיימים בפנייה; משתתפים צפויים ובפועל מוצגים זה לצד זה, בתוויות נפרדות.
export default function CompletedLectureSummary({ opportunity: o, form, lecturer }) {
  const formatLabel = FORMATS.find((f) => f.value === form.format)?.label || "";
  const place = form.format === "virtual" ? formatLabel : [form.location, formatLabel].filter(Boolean).join(" · ");

  return (
    <section className="overflow-hidden rounded-xl border border-board-ops/25 bg-card">
      <div className="flex items-center gap-3 border-b border-board-ops/15 bg-board-ops-soft/60 px-4 py-3">
        <LecturerThumb lecturer={lecturer} size="row" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-board-ops">המרצה שהעביר את ההרצאה</p>
          {o.lecturer ? (
            <Link
              to="/lecturers/$lecturerId"
              params={{ lecturerId: o.lecturer }}
              className="block truncate text-[16px] font-semibold text-foreground transition-colors hover:text-primary"
            >
              {lecturer?.name || "מרצה"}
            </Link>
          ) : (
            <p className="text-[14px] text-muted-foreground">לא שובץ מרצה</p>
          )}
        </div>
        {o.lecturer && (
          <div className="ms-auto shrink-0">
            <CorrectLecturer opportunityId={o.id} currentId={o.lecturer} currentName={lecturer?.name} />
          </div>
        )}
      </div>

      <dl className="grid gap-x-6 gap-y-3.5 px-4 py-3.5 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryItem icon={BookOpen} label="נושא ההרצאה" wide>{topicText(form.topic)}</SummaryItem>
        <SummaryItem icon={CalendarClock} label="תאריך ושעה">
          {form.date ? <span className="tabular-nums">{fmt(form.date)}{form.time && ` · ${form.time}`}</span> : NONE}
        </SummaryItem>
        <SummaryItem icon={MapPin} label="מיקום ואופן">{place || NONE}</SummaryItem>
        <SummaryItem icon={Wallet} label="מחיר ללקוח">{form.fee ? <span className="tabular-nums">₪{form.fee}</span> : NONE}</SummaryItem>
        <SummaryItem icon={Users} label="משתתפים">
          <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span className="inline-flex items-baseline gap-1.5">
              <span className="text-[12px] font-medium text-muted-foreground">צפוי</span>
              <span className="tabular-nums">{form.participants || "לא צוין"}</span>
            </span>
            <LectureSummaryRow opportunity={o} />
          </span>
        </SummaryItem>
        {o.executionDate && (
          <SummaryItem icon={CalendarCheck} label="סומנה כהתקיימה">
            <span className="tabular-nums">{fmt(o.executionDate)}</span>
          </SummaryItem>
        )}
      </dl>
    </section>
  );
}