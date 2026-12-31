import { Ban } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";
import { isRestorableView } from "@/lib/lecture-restore";
import RestoreLectureButton from "@/components/admin/lectures/RestoreLectureButton";

// פנייה שנסגרה: מה קרה, הסיבה וההערה. הפנייה וכל פרטיה נשמרים, ומופיעים ב״הרצאות״ ← ״לא יצאו לפועל״ ובכרטיס הלקוח.
// כפתור אחד, ״החזרת הפנייה״ (RestoreLectureButton): נסגרה בטעות, או שהלקוח חזר. ״לחזור אליהם״ חוזרת מהמאגר שלה.
export default function ClosedInquiryNotice({ opportunity }) {
  const canReopen = ["cancelled", "not_held"].includes(opportunity.opStatus) || opportunity.salesStatus === "did_not_happen";
  const cancelled = opportunity.opStatus === "cancelled" || opportunity.salesStatus === "did_not_happen";
  const title = cancelled
    ? opportunity.lecturer ? "ההרצאה בוטלה" : "הפנייה בוטלה"
    : opportunity.opStatus === "not_held" ? "ההרצאה לא התקיימה" : "הפנייה נסגרה כהזדמנות עתידית";
  // הרצאה שלא התקיימה — הסיבה שניר בחר בלוח; ביטול — סיבת הביטול הקיימת.
  // (״לא התקיימה״ ישנה — רק הסיכום: הלקוח ביטל / המרצה ביטל / אחר.)
  const reason = opportunity.lossReason ? labelOf("loss_reason", opportunity.lossReason)
    : opportunity.opStatus === "not_held" && opportunity.notHeldReason ? labelOf("not_held_reason", opportunity.notHeldReason) : "";
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-border/70 bg-card px-5 py-3">
      <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-foreground">
        <Ban className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> {title}
      </span>
      {reason && (
        <span className="text-[13px] text-muted-foreground">
          {opportunity.opStatus === "not_held" ? "סיבה" : "סיבת הביטול"}: <span className="font-semibold text-foreground">{reason}</span>
        </span>
      )}
      {opportunity.closeNote && <span className="text-[13px] text-foreground">{opportunity.closeNote}</span>}
      {canReopen && (
        <span className="ms-auto">
          <RestoreLectureButton
            opportunityId={opportunity.id}
            kind={opportunity.salesStatus === "approved" && opportunity.lecturer ? "lecture" : "inquiry"}
            canRestore={isRestorableView(opportunity)}
            variant="notice"
          />
        </span>
      )}
    </div>
  );
}