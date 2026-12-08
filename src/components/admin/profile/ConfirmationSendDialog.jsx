import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { UserCheck, Loader2, AlertCircle, Mail, User, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lecturerById } from "@/lib/live-data";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { AssignmentOutcome } from "./AssignmentOutcome";
import AssignmentTerms from "./AssignmentTerms";
import { formFromView, assignMissingOf } from "@/lib/inquiry";
import { assignMissingMessage } from "@/lib/assign-gate";

// חלונית שיבוץ — ניר מאשר את המרצה הנבחר; השרת משבץ, סוגר בקשות מקבילות ומחזיר את מצב ההודעות.
// אין שלב אישור לקוח: ההודעות יוצאות מיד עם השיבוץ.
export function ConfirmationSendDialog({ opportunity, lecturerId, open, onClose, onConfirm }) {
  const assign = useServerFn(adminAssignLecturer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState(null);
  const [noCharge, setNoCharge] = useState(false);
  const [clientApproved, setClientApproved] = useState(false);
  const lecturer = lecturerId ? lecturerById(lecturerId) : null;
  const hasFee = opportunity?.fee != null && opportunity?.fee !== "";
  // מספר משתתפים וקהל יעד — אותה בדיקה שהשרת אוכף בשיבוץ.
  const detailsMissing = opportunity ? assignMissingOf(formFromView(opportunity)) : [];
  const ready = (hasFee || noCharge) && clientApproved && !detailsMissing.length;

  if (!lecturer) return null;

  const close = () => {
    if (busy) return;
    const done = !!outcome;
    setOutcome(null);
    setError("");
    setNoCharge(false);
    setClientApproved(false);
    onClose?.();
    if (done) onConfirm?.();
  };

  const handleAssign = async () => {
    setBusy(true);
    setError("");
    const res = await assign({ data: { opportunityId: String(opportunity.id), lecturerId, noCharge: !hasFee && noCharge, clientApproved } }).catch(() => ({ ok: false, errors: { _form: "השיבוץ נכשל — בדקו את החיבור ונסו שוב" } }));
    setBusy(false);
    if (res?.ok) setOutcome(res.channels);
    else setError(Object.values(res?.errors || {})[0] || "השיבוץ נכשל — נסו שוב");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="max-h-[90vh] max-w-[540px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-bold text-foreground">{outcome ? "השיבוץ הושלם" : "שיבוץ המרצה"}</DialogTitle>
        </DialogHeader>

        {outcome ? (
          <AssignmentOutcome channels={outcome} opportunityId={String(opportunity.id)} />
        ) : (
          <div className="space-y-3">
            <Block icon={User} title="המרצה הנבחר" accent>
              <div className="text-[16px] font-bold text-foreground">{lecturer.name}</div>
              <div className="text-[14px] text-muted-foreground">{[lecturer.email, lecturer.phone].filter(Boolean).join(" · ")}</div>
            </Block>
            <Block icon={Mail} title="הלקוח">
              <div className="text-[16px] font-bold text-foreground">{opportunity.contact || "—"}</div>
              <div className="text-[14px] text-muted-foreground">{[opportunity.org, opportunity.contactEmail].filter(Boolean).join(" · ")}</div>
            </Block>
            <Block icon={Calendar} title="פרטי ההרצאה">
              <div className="text-[14px] text-foreground">{[opportunity.topic, opportunity.date, opportunity.time].filter(Boolean).join(" · ") || "—"}</div>
            </Block>
            <AssignmentTerms fee={opportunity.fee} noCharge={noCharge} setNoCharge={setNoCharge} clientApproved={clientApproved} setClientApproved={setClientApproved} />
            {detailsMissing.length > 0 && (
              <p className="flex items-center gap-2 text-[13.5px] font-semibold text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" /> {assignMissingMessage(detailsMissing)}
              </p>
            )}
            <p className="text-[13px] text-muted-foreground">
              עם האישור: המרצה ישובץ, בקשות הזמינות של שאר המרצים ייסגרו (התשובות נשמרות), המרצה יקבל הודעה במערכת והלקוח יקבל עדכון בדוא״ל
            </p>
            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[14px] font-semibold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          {outcome ? (
            <button onClick={close} className="btn-primary flex-1">סיום</button>
          ) : (
            <>
              <button onClick={close} disabled={busy} className="btn-ghost flex-1">ביטול</button>
              <button onClick={handleAssign} disabled={busy || !ready} className="btn-primary flex-1">
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> משבץ…</> : <><UserCheck className="h-4 w-4" /> {error ? "נסו שוב" : "שיבוץ ושליחת הודעות"}</>}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Block({ icon: Icon, title, accent, children }) {
  return (
    <div className={`rounded-xl border p-3 ${accent ? "border-green-200 bg-green-50/50" : "border-border bg-muted/30"}`}>
      <div className={`mb-1 flex items-center gap-2 text-[14px] font-bold ${accent ? "text-green-700" : "text-foreground"}`}>
        <Icon className="h-4 w-4" /> {title}
      </div>
      {children}
    </div>
  );
}

export default ConfirmationSendDialog;