import { useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AssignmentOutcome } from "./AssignmentOutcome";

// מסך «השיבוץ הושלם» (הודעת WhatsApp וזימון למרצה) — מוצג ברמת האפליקציה ולא בתוך הרכיב ששיבץ.
// אחרי שיבוץ הנתונים מתרעננים והפנייה עוברת ל«מתוכננת», והרכיב ששיבץ (מרכז המרצים, כרטיס בלוח) נעלם.
// לכן התוצאה נשמרת כאן, והחלון נשאר פתוח עד «סיום».
let current = null;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

// payload: { channels, opportunityId, direct, othersClosed }
export function showAssignmentOutcome(payload) {
  current = payload;
  emit();
}

const close = () => {
  current = null;
  emit();
};

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export default function AssignmentOutcomeHost() {
  const outcome = useSyncExternalStore(subscribe, () => current, () => null);
  return (
    <Dialog open={!!outcome} onOpenChange={(v) => !v && close()}>
      {outcome && (
        <DialogContent
          dir="rtl"
          className="max-h-[90vh] max-w-[560px] gap-3 overflow-y-auto [&>button:last-child]:left-4 [&>button:last-child]:right-auto"
        >
          <DialogHeader className="pe-8 text-right sm:text-right">
            <DialogTitle className="text-[19px] font-bold text-foreground">השיבוץ הושלם</DialogTitle>
          </DialogHeader>
          <AssignmentOutcome channels={outcome.channels} opportunityId={outcome.opportunityId} direct={!!outcome.direct} othersClosed={!!outcome.othersClosed} />
          <button type="button" onClick={close} className="btn-primary w-full">סיום</button>
        </DialogContent>
      )}
    </Dialog>
  );
}
