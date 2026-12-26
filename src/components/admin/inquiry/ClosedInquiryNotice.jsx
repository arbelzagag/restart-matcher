import { Ban } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";
import { isRestorableView } from "@/lib/lecture-restore";
import RestoreLectureButton from "@/components/admin/lectures/RestoreLectureButton";

// פנייה שנסגרה: מה קרה וסיבת הביטול הקיימת. הפנייה וכל פרטיה נשמרים, ונגישים גם מכרטיס הלקוח.
// הרצאה שבוטלה, פנייה שבוטלה לפני שיבוץ או ״לא יצאה לפועל״ — כפתור שחזור
// (חזרה ל״בירור וסגירת פרטים״; ראו lecture-restore.server.js). הרצאה = אושרה ושובץ לה מרצה; אחרת ״פנייה״.
export default function ClosedInquiryNotice({ opportunity }) {
  const cancelled = opportunity.opStatus === "cancelled" || opportunity.salesStatus === "did_not_happen";
  const title = cancelled
    ? opportunity.lecturer ? "ההרצאה בוטלה" : "הפנייה בוטלה"
    : opportunity.opStatus === "not_held" ? "ההרצאה לא התקיימה" : "הפנייה נסגרה כהזדמנות עתידית";
  // הרצאה שלא התקיימה — הסיבה שניר בחר בלוח; ביטול — סיבת הביטול הקיימת.
  const reason = opportunity.opStatus === "not_held"
    ? opportunity.notHeldReason ? labelOf("not_held_reason", opportunity.notHeldReason) : ""
    : opportunity.lossReason ? labelOf("loss_reason", opportunity.lossReason) : "";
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
      <span className="text-[12.5px] text-muted-foreground">הפנייה וכל פרטיה נשמרים גם בכרטיס הלקוח</span>
      {/* שחזור ל״בירור וסגירת פרטים״. לחן: מול ״פתיחה מחדש״ — ראו ההערה בראש lecture-restore.server.js */}
      {isRestorableView(opportunity) && (
        <span className="ms-auto">
          <RestoreLectureButton
            opportunityId={opportunity.id}
            kind={opportunity.salesStatus === "approved" && opportunity.lecturer ? "lecture" : "inquiry"}
            variant="notice"
          />
        </span>
      )}
    </div>
  );
}