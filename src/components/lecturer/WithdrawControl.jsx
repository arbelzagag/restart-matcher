import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateMyAssignment } from "@/lib/assignment-risk-fns";

// הרצאה משובצת: המרצה יכול לעדכן שאינו יכול להעביר אותה. השיבוץ לא מתבטל — ניר מקבל התראה ויחזור אליו.
export function WithdrawControl({ lecture, onChanged }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    const res = await updateMyAssignment({ data: { opportunityId: lecture.id, action, note: note.trim() || undefined } })
      .catch(() => ({ ok: false, errors: { _form: "העדכון נכשל, נסו שוב" } }));
    setBusy(false);
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "העדכון נכשל, נסו שוב");
    toast.success(action === "withdraw" ? "העדכון נשלח לניר, הוא יחזור אליך בהקדם" : "תודה! עדכנו שההרצאה בתוקף");
    setOpen(false);
    setNote("");
    onChanged?.();
  };

  if (lecture.withdrawn) {
    return (
      <div role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[14px] text-amber-900">
        <p className="flex items-start gap-2 font-semibold">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          עדכנת שאינך יכול/ה להעביר את ההרצאה. ניר קיבל התראה ויחזור אליך
        </p>
        {lecture.withdrawNote && <p className="mt-1 pr-6 text-[13px]">ההערה שלך: {lecture.withdrawNote}</p>}
        <button type="button" disabled={busy} onClick={() => run("confirm")} className="mt-2 mr-6 text-[13px] font-semibold text-primary underline-offset-2 hover:underline disabled:opacity-50">
          {busy ? <Loader2 className="inline h-3.5 w-3.5 animate-spin" /> : "בעצם אני כן יכול/ה להעביר אותה"}
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 text-[13px] font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
        משהו השתנה? אני כבר לא יכול/ה להעביר את ההרצאה
      </button>
    );
  }

  return (
    <div className="mt-4 space-y-2 rounded-xl border border-border bg-muted/40 p-3">
      <p className="text-[13.5px] text-foreground">ניר יקבל התראה מיידית. השיבוץ לא מתבטל עד שתדברו, כדי שנוכל למצוא פתרון יחד.</p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="מה קרה? (לא חובה)"
        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
      />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => run("withdraw")} className="btn-primary h-9 text-[13.5px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "לעדכן את ניר"}
        </button>
        <button type="button" disabled={busy} onClick={() => setOpen(false)} className="btn-ghost h-9 text-[13.5px]">ביטול</button>
      </div>
    </div>
  );
}

export default WithdrawControl;
