import { CalendarClock, Check, Clock, Hourglass, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { responseGroupOf } from "@/lib/response-groups";

// פעילות מקבילה לפנייה: בקשות הזמינות שכבר נשלחו.
// זו אינה שלב בצינור — היא מוצגת לצד הפעולה הבאה כדי שיהיה ברור על מה ממתינים.
// סיבות שחוסמות שליחה מוצגות ליד כפתור השליחה בלבד, לא כאן.
export default function ParallelActivity({ invited = [], nameOf }) {
  const live = invited.filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  if (!live.length) return null;

  const inGroup = (key) => live.filter((r) => responseGroupOf(r) === key);
  const waiting = inGroup("pending");
  const approved = inGroup("approved");
  const alt = inGroup("alt");
  const interested = inGroup("interested");
  const names = waiting.slice(0, 3).map((r) => nameOf(r.lecturerId));
  const rest = waiting.length - names.length;

  const chip = (icon, n, label, tone) =>
    n > 0 && (
      <span className={cn("inline-flex items-center gap-1 text-[12px] font-semibold", tone)}>
        {icon}
        <span className="tabular-nums font-bold">{n}</span> {label}
      </span>
    );

  return (
    <div className="rounded-xl border border-board-match/25 bg-board-match-soft/50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-bold text-board-match">
          <Users className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
          פעילות מקבילה לפנייה
        </span>
        {chip(<Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />, approved.length, "אישרו זמינות", "text-signal-ok")}
        {chip(<Hourglass className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />, interested.length, "מעוניינים · מועד פתוח", "text-[#4b3db0]")}
        {chip(<Clock className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />, waiting.length, "ממתינים לתשובה", "text-signal-wait")}
        {chip(<CalendarClock className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />, alt.length, "הציעו מועד חלופי", "text-board-sales")}
      </div>

      {names.length > 0 && (
        <p className="mt-1 truncate text-[12px] text-muted-foreground">
          ממתינים ל: <span className="font-semibold text-foreground">{names.join(" · ")}</span>
          {rest > 0 && <span> ועוד {rest}</span>}
        </p>
      )}
    </div>
  );
}