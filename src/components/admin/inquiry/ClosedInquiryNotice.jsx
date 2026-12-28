import { useState } from "react";
import { Ban, RotateCcw } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";
import { useBoardActions } from "@/components/admin/board/useBoardActions";
import { isRestorableView } from "@/lib/lecture-restore";
import RestoreLectureButton from "@/components/admin/lectures/RestoreLectureButton";

// פנייה שנסגרה: מה קרה וסיבת הביטול הקיימת. הפנייה וכל פרטיה נשמרים, ונגישים גם מכרטיס הלקוח.
// הרצאה שבוטלה, פנייה שבוטלה לפני שיבוץ או ״לא יצאה לפועל״ — כפתור שחזור
// (חזרה ל״בירור וסגירת פרטים״; ראו lecture-restore.server.js). הרצאה = אושרה ושובץ לה מרצה; אחרת ״פנייה״.
export default function ClosedInquiryNotice({ opportunity }) {
  const { reopen } = useBoardActions();
  const [busy, setBusy] = useState(false);
  // נסגרה בטעות (בוטלה / לא יצאה לפועל / לא רלוונטי / לא התקיימה) — אפשר לפתוח מחדש. ״לחזור אליהם״ חוזרת מהמאגר.
  const canReopen = ["cancelled", "not_held"].includes(opportunity.opStatus) || opportunity.salesStatus === "did_not_happen";
  // שחזור — הלקוח חזר אחרי ביטול: הפנייה חוזרת ל״בירור וסגירת פרטים״ ובוחרים מרצה מחדש (lecture-restore.server.js).
  const canRestore = isRestorableView(opportunity);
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
      {(canReopen || canRestore) && (
        <span className="ms-auto flex flex-wrap items-center gap-2">
          {canReopen && (
            <button
              type="button"
              disabled={busy}
              title="נסגרה בטעות: הכול חוזר כמו שהיה"
              onClick={async () => { setBusy(true); await reopen(opportunity); setBusy(false); }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-[13.5px] font-semibold text-foreground hover:bg-muted disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> פתיחה מחדש
            </button>
          )}
          {canRestore && (
            <RestoreLectureButton
              opportunityId={opportunity.id}
              kind={opportunity.salesStatus === "approved" && opportunity.lecturer ? "lecture" : "inquiry"}
              variant="notice"
            />
          )}
        </span>
      )}
    </div>
  );
}