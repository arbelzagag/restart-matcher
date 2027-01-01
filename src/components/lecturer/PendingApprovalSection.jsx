import { ChevronLeft } from "lucide-react";
import { KINDS } from "@/lib/calendar-kinds";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { useLectureDetails } from "@/lib/lecture-details-context";

// הרצאות שסימנת בהן ״זמין״ — ממתינות לאישור השיבוץ (האירועים מגיעים מלוח המרצה).
// אותה תבנית אחידה כמו ״הרצאות מתוכננות״ (UpcomingLectureRow): כותרת עם סוג הלקוח, שמו והמועד, ומתחת מקום ופורמט · מצב ותיאום.
// התגית הכחולה — אותו צבע ואותה תווית כמו בלוח (calendar-kinds.js). לחיצה פותחת את פרטי ההרצאה המלאים.
export default function PendingApprovalSection({ events }) {
  const openLecture = useLectureDetails();
  const rows = (events || []).filter((e) => e.kind === "available");
  if (!rows.length) return null;
  const k = KINDS.available;
  return (
    <section className="mb-8">
      <h2 className="mb-4 text-sm font-semibold text-foreground">ממתינות לאישור ({rows.length})</h2>
      <div className="space-y-2">
        {rows.map((e) => {
          // e.opportunityId — מזהה ההזמנה (האירוע עצמו הוא בקשת הזמינות).
          const onOpen = openLecture && e.opportunityId ? () => openLecture(e.opportunityId, e) : null;
          return (
            <LectureOpenable key={e.id} onOpen={onOpen} className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <LectureCardHead item={e}>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${k.chip}`}>{k.label}</span>
                {onOpen && <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
              </LectureCardHead>
              {/* אותו ניסוח כמו בכרטיס ״פנייה שנענתה״ ובחלון פרטי ההרצאה. */}
              <LectureCardFacts item={e} status="ענית: המועד מתאים לי · ממתין להחלטת שיבוץ" />
            </LectureOpenable>
          );
        })}
      </div>
    </section>
  );
}
