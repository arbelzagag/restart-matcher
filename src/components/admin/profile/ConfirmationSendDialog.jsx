import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getPaymentKey } from "@/lib/settings-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lecturerById } from "@/lib/live-data";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { adminDirectAssign } from "@/lib/direct-assign-fns";
import { showAssignmentOutcome } from "./AssignmentOutcomeHost";
import AssignmentForm from "./AssignmentForm";

// חלון אישור השיבוץ — ניר מאשר את המרצה הנבחר; השרת משבץ, סוגר בקשות מקבילות ומחזיר את מצב ההודעות.
// אחרי שיבוץ מוצלח החלון נסגר, ומסך «השיבוץ הושלם» נפתח ברמת האפליקציה (AssignmentOutcomeHost),
// כי הרכיב שפתח את החלון נעלם כשהפנייה עוברת ל«מתוכננת».
// editor (ממסך הפנייה): הטופס ושמירת הפנייה הקיימים — להשלמת מחיר ופרטים חסרים מתוך החלון.
// direct — שיבוץ ישיר ({ channel, date?, time? }): הזמינות נרשמת רק עכשיו, יחד עם השיבוץ, בצעד אחד בשרת.
export function ConfirmationSendDialog({ opportunity, lecturerId, open, onClose, onConfirm, editor, direct }) {
  const assignOne = useServerFn(adminAssignLecturer);
  const assignDirect = useServerFn(adminDirectAssign);
  const assign = ({ data }) => (direct ? assignDirect({ data: { ...data, ...direct, confirmed: true } }) : assignOne({ data }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lecturer = lecturerId ? lecturerById(lecturerId) : null;
  // מפתח התשלומים השמור (מסך ״הגדרות״). Infinity לא עובר ב-JSON — המדרגה האחרונה מגיעה עם upTo: null.
  const { data: tiers } = useQuery({
    queryKey: ["payment-key"],
    queryFn: () => getPaymentKey(),
    enabled: !!open,
    select: (t) => t.map((x, i) => ({ ...x, upTo: i === t.length - 1 ? Infinity : x.upTo })),
  });

  if (!lecturer) return null;

  const close = () => {
    if (busy) return;
    setError("");
    onClose?.();
  };

  // פרטים שהושלמו בחלון נשמרים קודם בשמירת הפנייה הרגילה; השיבוץ מתבצע רק אחרי שמירה מוצלחת.
  const confirm = async ({ patch, noCharge, clientApproved, lecturerFee }) => {
    setBusy(true);
    setError("");
    if (Object.keys(patch).length && !(await editor?.saveDetails(patch))) {
      setBusy(false);
      return setError("הפרטים לא נשמרו, ולכן השיבוץ לא בוצע");
    }
    const res = await assign({ data: { opportunityId: String(opportunity.id), lecturerId, noCharge, clientApproved, lecturerFee } })
      .catch(() => ({ ok: false, errors: { _form: "השיבוץ נכשל — בדקו את החיבור ונסו שוב" } }));
    setBusy(false);
    if (res?.ok) {
      showAssignmentOutcome({ channels: res.channels, opportunityId: String(opportunity.id), direct: !!direct, othersClosed: (opportunity.invited || []).some((r) => r.lecturerId !== lecturerId && r.sendStatus !== "draft" && r.status !== "cancelled") });
      setError("");
      onClose?.();
      onConfirm?.(res.channels);
    } else setError(Object.values(res?.errors || {})[0] || "השיבוץ נכשל — נסו שוב");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      {/* RTL: הכותרת מימין, כפתור הסגירה (הילד האחרון) משמאל */}
      <DialogContent
        dir="rtl"
        className="max-h-[90vh] max-w-[480px] gap-3 overflow-y-auto [&>button:last-child]:left-4 [&>button:last-child]:right-auto"
      >
        <DialogHeader className="pe-8 text-right sm:text-right">
          <DialogTitle className="text-[19px] font-bold text-foreground">{direct ? "שיבוץ ישיר" : "אישור השיבוץ"}</DialogTitle>
        </DialogHeader>

        <AssignmentForm
          opportunity={opportunity}
          lecturer={lecturer}
          editor={editor}
          direct={!!direct}
          busy={busy}
          error={error}
          onCancel={close}
          onConfirm={confirm}
          tiers={tiers}
        />
      </DialogContent>
    </Dialog>
  );
}

export default ConfirmationSendDialog;