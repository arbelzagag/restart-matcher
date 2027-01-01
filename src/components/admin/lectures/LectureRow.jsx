import InquiryNumber from "@/components/admin/InquiryNumber";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, CheckCircle2, Clock, Flag, MapPin, User, Users, Video } from "lucide-react";
import SignalText from "@/components/SignalText";
import { LECTURE_KINDS } from "@/lib/lectures";
import { formatDateLong, parseDate } from "@/lib/lecturer-format";
import { cn } from "@/lib/utils";
import ReturnedTag from "@/components/admin/ReturnedTag";
import RestoreLectureButton from "./RestoreLectureButton";
import ReturnToBoardButton from "./ReturnToBoardButton";

const WEEKDAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const NONE = "טרם נקבע";

// שורה ברשימות ״התקיימו״ ו״לא יצאו לפועל״. תוכן השורה הוא קישור אחד לעמוד הפנייה.
// לא יצאה לפועל: הסיבה בעמודה קבועה, ולחיצה עליה מסננת לפיה; בשורת הפרטים — באיזה שלב נפלה. לצד הקישור (לא בתוכו: כפתור בתוך קישור אינו תקין)
// כפתור ״החזרה״ (RestoreLectureButton).
// from=lectures: כפתור החזרה בעמוד הפנייה מחזיר למסך ״הרצאות״, ולא ללוח הראשי.
// המצב מוצג תמיד באייקון ובטקסט, לא בצבע בלבד; תוויות האייקונים קיימות לקורא מסך.
// l — מבנה ההרצאה מהשרת (lectureView ב-lectures.server.js).
export default function LectureRow({ l, lecturerName, today, onOpen, reason, onReason, completedView = false }) {
  const fallen = l.kind === "cancelled";
  const kind = LECTURE_KINDS[l.kind];
  const BadgeIcon = kind.icon;
  const d = parseDate(l.day);
  const virtual = l.format === "virtual";
  const place = virtual ? "הרצאה מקוונת" : String(l.location || "").trim();
  // מתוכננת שמועדה עבר — אותו חיווי כמו בכרטיס בלוח: ההרצאה עוברת ל״התקיימה״ רק כשניר מתעד ביצוע.
  const overdue = l.kind === "planned" && !!l.day && l.day < today;
  // ״הושלמו״: אותו מקום של ״החזרה״, אבל פעולה אחרת — רק ביטול סימון התשלום וחזרה ללוח.
  const returnable = completedView && l.closed;

  return (
    <div className="flex items-stretch rounded-lg border border-board-line bg-card transition-all hover:border-board-muted/40 hover:shadow-[0_2px_8px_rgba(18,54,59,0.08)]">
      <Link
        to="/inquiries/$id"
        params={{ id: l.id }}
        search={{ from: "lectures" }}
        onClick={onOpen}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-3 px-3 py-2.5 transition-colors hover:bg-board-page focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1 md:px-3.5",
          fallen || returnable ? "rounded-s-lg" : "rounded-lg"
        )}
      >
        <span aria-hidden="true" className="flex w-11 shrink-0 flex-col items-center rounded-md bg-board-page py-1 text-center">
          <span className="text-[19px] font-bold leading-tight tabular-nums text-board-ink">{d ? d.getDate() : "—"}</span>
          <span className="text-[11.5px] font-semibold leading-tight text-board-muted">{d ? `יום ${WEEKDAYS[d.getDay()]}` : ""}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">{d ? `${fallen && !l.lecturer ? "מועד מבוקש: " : ""}${formatDateLong(l.day)}` : "ללא מועד"}. </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-0 truncate text-[15px] font-semibold leading-tight text-board-ink">{l.org || l.contact || "פנייה"}</span>
            {returnable && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#bfe3d1] bg-[#e7f5ee] px-2 py-0.5 text-[11.5px] font-semibold leading-none text-[#166a4b]">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                {l.free ? "ללא חיוב · הטיפול הסתיים" : "הלקוח שילם"}
              </span>
            )}
            <InquiryNumber number={l.number} className="shrink-0 text-[12.5px] font-semibold leading-none text-board-muted" />
            {!fallen && (
              <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-semibold leading-none", kind.chip)}>
                <BadgeIcon className="h-3 w-3" aria-hidden="true" />
                {kind.label}
              </span>
            )}
            <ReturnedTag at={l.returnedAt} />
          </span>
          <span className={cn("mt-0.5 block truncate text-[13.5px]", l.topic ? "text-board-ink" : "text-board-muted")}>
            <span className="sr-only">נושא: </span>
            {l.topic || "נושא טרם נקבע"}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[12.5px] text-board-muted">
            {fallen && <Meta icon={Flag} label="מתי נפלה">{l.fellAt ? `נפלה בשלב: ${l.fellAt}` : "ההרצאה לא התקיימה"}</Meta>}
            {(!fallen || l.lecturer) && <Meta icon={User} label="מרצה">{lecturerName || NONE}</Meta>}
            {l.time && (
              <Meta icon={Clock} label="שעה">
                <span dir="ltr" className="tabular-nums">{l.time}</span>
              </Meta>
            )}
            {place && <Meta icon={virtual ? Video : MapPin} label="מיקום">{place}</Meta>}
            {l.kind === "held" && l.actualAttendees != null && <Meta icon={Users} label="משתתפים בפועל">{l.actualAttendees} משתתפים</Meta>}
          </span>
          {l.closeNote && <span className="mt-1 block truncate text-[12.5px] text-board-muted"><span className="sr-only">הערה: </span>{l.closeNote}</span>}
          {overdue && (
            <SignalText tone="action" icon={CheckCircle2} className="mt-1">
              המועד עבר · לתיעוד ביצוע
            </SignalText>
          )}
        </span>
      </Link>
      {returnable && (
        <div className="flex shrink-0 items-center border-s border-board-line px-2.5 md:px-3">
          <ReturnToBoardButton opportunityId={l.id} org={l.org || ""} />
        </div>
      )}
      {fallen && (
        <div className="flex w-[104px] shrink-0 items-center justify-center px-1.5 sm:w-[210px]">
          <ReasonTag l={l} on={reason === l.reasonKey} onReason={onReason} />
        </div>
      )}
      {fallen && (
        <div className="flex shrink-0 items-center border-s border-board-line px-2.5 md:px-3">
          <RestoreLectureButton opportunityId={l.id} org={l.org || l.contact || ""} kind={l.lecturer ? "lecture" : "inquiry"} canRestore={l.statusKey !== "not_held"} variant="row" navigateAfter />
        </div>
      )}
    </div>
  );
}

// הסיבה — כמו סטטוס בטבלה: אותו מקום בכל שורה. לחיצה מציגה רק את מי שנפל מאותה סיבה, ולחיצה נוספת מבטלת.
const REASON_TAG = "max-w-full rounded-lg border px-2.5 py-1.5 text-center text-[12.5px] font-semibold leading-tight";
function ReasonTag({ l, on, onReason }) {
  if (!l.reasonKey) return <span className="text-[12.5px] text-board-muted">{l.reason || "לא נרשמה סיבה"}</span>;
  return (
    <button
      type="button"
      aria-pressed={on}
      title={on ? "ביטול הסינון" : `להציג רק: ${l.reason}`}
      onClick={() => onReason(l.reasonKey)}
      className={cn(REASON_TAG, "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40", on ? "border-primary bg-primary text-primary-foreground" : cn(LECTURE_KINDS.held.chip, "hover:border-primary/50 hover:text-primary"))}
    >
      <span className="sr-only">סיבה: </span>{l.reason}
    </button>
  );
}

function Meta({ icon: Icon, label, children }) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      <span className="min-w-0 max-w-[280px] truncate">{children}</span>
    </span>
  );
}