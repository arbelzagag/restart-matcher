import { AlertTriangle, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { countdownOf, dayDate } from "@/lib/lecture-countdown";
import { SIDE_CARD } from "./ChecklistGroup";
import PlannedLecturerRow from "./PlannedLecturerRow";

const TONES = {
  far: "bg-board-ops-soft text-board-ops",
  soon: "bg-[#fdf0d8] text-[#7a4c0a]",
  today: "bg-board-ops text-white",
  past: "bg-[#fde9eb] text-[#a8222f]",
};

// שלב 5: כרטיס אחד — המרצה המשובץ, והמועד הגדול עם תגית ספירה לאחור קטנה לידו. המחיר — בכרטיס «מחיר ותשלום» בצד.
// פעולות נדירות (החלפה, שחרור, עריכה) בתפריט ⋮. כשהשיבוץ בסיכון, ״החלפת מרצה״ יוצאת מהתפריט לכפתור.
export default function PlannedLecture({ opportunity: o, form, lecturer, onEdit, onReplace, onRelease, scheduleDirty }) {
  // הבקשה של המרצה המשובץ — לתגית ״שובץ ישירות״ / ״אושר בטלפון״ כשניר תיעד את הזמינות בעצמו.
  const invite = (o.invited || []).find((r) => r.lecturerId === o.lecturer && r.status !== "cancelled");
  const count = countdownOf(form.date, form.time);
  const virtual = form.format === "virtual";
  const people = String(form.participants ?? "").trim();
  const details = [
    virtual ? "הרצאה מקוונת" : form.location || "מיקום טרם נקבע",
    form.format === "physical" && "הרצאה פיזית",
    people && (/^\d+$/.test(people) ? `${people} משתתפים צפויים` : `משתתפים: ${people}`),
  ].filter(Boolean);
  return (
    <section id="assign" aria-labelledby="planned-heading" className={cn(SIDE_CARD, "scroll-mt-6 space-y-3.5 px-5 py-4")}>
      <h2 id="planned-heading" className="text-[18px] font-bold text-board-ops">ההרצאה</h2>
      <PlannedLecturerRow
        lecturerId={o.lecturer}
        lecturer={lecturer}
        preferred={(o.preferred || []).includes(o.lecturer)}
        invite={invite}
        atRisk={!!o.assignmentAtRisk}
        onReplace={onReplace}
        onRelease={onRelease}
        onEdit={() => onEdit?.("logistics")}
      />
      {o.assignmentAtRisk && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-[#fde9eb] px-3.5 py-2.5 text-[#a8222f]">
          <p className="flex items-start gap-1.5 text-[14px] font-semibold">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> התקבל עדכון שהמרצה לא יכול להגיע. השיבוץ בסיכון.
          </p>
          <button type="button" onClick={onReplace} className="btn-primary h-9 px-4 text-[14px]">החלפת מרצה</button>
        </div>
      )}
      {o.awaitingReconfirm && (
        <p className="flex items-start gap-1.5 text-[13.5px] font-semibold text-muted-foreground">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> ממתין לאישור המרצה למועד החדש
        </p>
      )}
      <div className="border-t border-border pt-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-[21px] font-bold leading-tight tabular-nums text-foreground">
            {form.date ? [dayDate(form.date), form.time].filter(Boolean).join(" · ") : "המועד טרם נקבע"}
          </p>
          {count && <span className={cn("whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold", TONES[count.tone])}>{count.text}</span>}
        </div>
        <p className="mt-1 text-[14.5px] text-muted-foreground">{details.join(" · ")}</p>
      </div>
      {/* מועד ומיקום שנשמרים מתעדכנים מיד גם אצל המרצה המשובץ, עם הודעה במערכת (בלי אימות זמינות מחדש). */}
      {scheduleDirty && (
        <p role="status" className="flex items-start gap-1.5 rounded-lg bg-signal-wait-soft px-3 py-2 text-[12.5px] font-semibold leading-snug text-signal-wait">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          בשמירה תישלח למרצה המשובץ הודעה על השינוי. כדאי לתאם לפני כן.
        </p>
      )}
    </section>
  );
}
