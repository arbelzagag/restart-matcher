import { cn } from "@/lib/utils";
import { dayDate } from "@/lib/lecture-countdown";
import { SIDE_CARD } from "./ChecklistGroup";
import ClientPayment from "./ClientPayment";
import HeldConfetti from "./HeldConfetti";
import LectureSummaryRow from "./LectureSummaryRow";
import MatchBanner from "./MatchBanner";
import PlannedLecturerRow from "./PlannedLecturerRow";

const dmy = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const PART = "border-t border-border pt-3.5";

// שלב 6: אותו כרטיס של שלב 5 ממשיך — מי העביר, מתי, כמה השתתפו בפועל ותשלום הלקוח.
// celebrate — מיד אחרי לחיצה על «התקיימה»: קונפטי ושורה שמחה, עד היציאה מהפנייה.
export default function CompletedLectureSummary({ opportunity: o, form, lecturer, onReplace, onPayment, busy, celebrate }) {
  const virtual = form.format === "virtual";
  const place = [virtual ? "הרצאה מקוונת" : form.location, form.format === "physical" && "הרצאה פיזית"].filter(Boolean).join(" · ");
  const invite = (o.invited || []).find((r) => r.lecturerId === o.lecturer && r.status !== "cancelled");
  const n = o.actualAttendees;
  return (
    <section aria-labelledby="held-heading" className={cn(SIDE_CARD, "relative space-y-3.5 px-5 py-4")}>
      {celebrate && (
        <div role="status">
          <MatchBanner title="איזה יופי, ההרצאה התקיימה!">
            {[n > 1 && `${n} משתתפים`, lecturer?.name].filter(Boolean).join(" · ")}
          </MatchBanner>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 id="held-heading" className="text-[18px] font-bold text-board-ops">ההרצאה</h2>
        <span className="rounded-full bg-signal-ok-soft px-2.5 py-0.5 text-[13px] font-bold text-signal-ok">✓ התקיימה</span>
        {o.executionDate && <span className="text-[13px] tabular-nums text-muted-foreground">סומנה ב־{dmy(o.executionDate)}</span>}
      </div>
      {o.lecturer
        ? <PlannedLecturerRow lecturerId={o.lecturer} lecturer={lecturer} preferred={(o.preferred || []).includes(o.lecturer)} invite={invite} label="מי שהעביר את ההרצאה" onReplace={onReplace} />
        : <p className="text-[14.5px] text-muted-foreground">לא שובץ מרצה</p>}
      <div className={PART}>
        <p className="text-[21px] font-bold leading-tight tabular-nums text-foreground">{form.date ? [dayDate(form.date), form.time].filter(Boolean).join(" · ") : "המועד לא צוין"}</p>
        {place && <p className="mt-1 text-[14.5px] text-muted-foreground">{place}</p>}
      </div>
      <div className={PART}><LectureSummaryRow opportunity={o} expected={form.participants} /></div>
      <div className={PART}><ClientPayment opportunity={o} onPayment={onPayment} busy={busy} /></div>
      {celebrate && <HeldConfetti />}
    </section>
  );
}
