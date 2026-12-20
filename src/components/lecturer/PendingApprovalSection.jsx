import { ChevronLeft, Clock, MapPin } from "lucide-react";
import { KINDS } from "@/lib/calendar-kinds";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { useLectureDetails } from "@/lib/lecture-details-context";

import { formatDateLong } from "@/lib/lecturer-format";

// הרצאות שסימנת בהן ״זמין״ — ממתינות לאישור השיבוץ.
export default function PendingApprovalSection({ events }) {
  const openLecture = useLectureDetails();
  const rows = (events || []).filter((e) => e.kind === "available");
  if (!rows.length) return null;
  const k = KINDS.available;
  return (
    <section className="mb-8">
      <h2 className="mb-4 text-sm font-semibold text-foreground">ממתינות לאישור ({rows.length})</h2>
      <div className="space-y-2">
        {rows.map((e) => (
          // לחיצה פותחת את פרטי ההרצאה המלאים (e.opportunityId — האירוע עצמו הוא בקשת הזמינות).
          <LectureOpenable
            key={e.id}
            onOpen={openLecture && e.opportunityId ? () => openLecture(e.opportunityId, e) : null}
            className={`flex items-center gap-4 rounded-xl border border-border border-r-4 bg-card p-4 shadow-sm ${k.bar}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{e.topic || "הרצאה"}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{e.org}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{formatDateLong(e.date)}{e.time ? ` · ${e.time}` : ""}</span>
                {e.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span>}
              </span>
            </span>
            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${k.chip}`}>{k.label}</span>
            {openLecture && e.opportunityId && <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
          </LectureOpenable>
        ))}
      </div>
    </section>
  );
}