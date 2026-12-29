import { useEffect, useState } from "react";
import { Loader2, Repeat, UserMinus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RELEASE_REASONS, RELEASE_LIMITS, defaultReleaseText } from "@/lib/release-assignment";

const label = "mb-1.5 block text-[14px] font-semibold text-foreground";

// ביטול שיבוץ / החלפת מרצה: ניר בוחר סיבה, רואה ועורך את ההודעה שתצא למרצה, ומחליט על מייל ביטול ליומן.
// אחרי הביטול: רשימת המרצים שהבקשה שלהם נסגרה בשיבוץ הקודם — אפשר לבחור אותם לשליחה מחדש (שום דבר לא נשלח לבד).
// onRelease(payload) → { ok, closed } · onPick(ids) — בחירת מרצים לשליחה מחדש.
// removed — המרצה המשובץ נמחק מהמערכת: ההחלפה עובדת, אבל אין למי לשלוח הודעה.
export default function ReleaseAssignmentDialog({ open, onClose, lecturer, removed = false, org, date, onRelease, onPick }) {
  const name = removed ? "מרצה שנמחק מהמערכת" : lecturer?.name || "המרצה";
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [text, setText] = useState(() => defaultReleaseText(org, date));
  const [calendar, setCalendar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(null);
  const noEmail = lecturer && lecturer.email === "";

  // כל פתיחה מתחילה מחדש — עם הנוסח לפי הפרטים העדכניים.
  useEffect(() => {
    if (!open) return;
    setReason("");
    setNote("");
    setText(defaultReleaseText(org, date));
    setCalendar(false);
    setClosed(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = reason && text.title.trim() && text.message.trim() && !busy;
  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    try {
      const res = await onRelease({ reason, note: note.trim() || undefined, title: text.title.trim(), message: text.message.trim(), calendarCancel: calendar });
      if (!res?.ok) return;
      if (res.closed?.length) setClosed(res.closed);
      else onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent dir="rtl" className="max-h-[90vh] gap-5 overflow-y-auto rounded-2xl p-7 text-right sm:max-w-[580px]">
        {closed ? (
          <>
            <DialogHeader className="space-y-2 text-right sm:text-right">
              <DialogTitle className="text-[21px] font-bold">השיבוץ בוטל</DialogTitle>
              <DialogDescription className="text-[15px] leading-relaxed">
                כשההרצאה שובצה, נסגרו הבקשות של המרצים האלה. אפשר לפנות אליהם שוב בבקשת זמינות חדשה, או לבחור מרצים אחרים.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-1.5">
              {closed.map((l) => (
                <li key={l.id} className="rounded-lg bg-muted/60 px-3 py-2 text-[14.5px] font-semibold text-foreground">{l.name || "מרצה"}</li>
              ))}
            </ul>
            <DialogFooter className="gap-2 border-t border-border pt-5 sm:justify-start">
              <button type="button" onClick={() => { onPick(closed.map((l) => l.id)); onClose(); }} className="btn-primary h-11 px-4 text-[14px]">
                לבחור אותם לשליחה מחדש
              </button>
              <button type="button" onClick={onClose} className="btn-ghost h-11 px-4 text-[14px]">לא עכשיו</button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="space-y-3 text-right sm:text-right">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <UserMinus className="h-5 w-5" />
                </span>
                <DialogTitle className="text-[21px] font-bold">לבטל את השיבוץ של {name}?</DialogTitle>
              </div>
              <DialogDescription asChild>
                <ul className="list-disc space-y-1 pe-1 ps-5 text-[14.5px] leading-relaxed text-muted-foreground">
                  {removed ? (
                    <li className="font-semibold text-amber-800">המרצה המשובץ נמחק מהמערכת. הבקשה שלו תיסגר, ולא תישלח לו הודעה או מייל</li>
                  ) : (
                    <li>הבקשה של {name} תיסגר, וההרצאה תוסר מהלוח שלו. הוא יקבל במערכת את ההודעה שכאן למטה</li>
                  )}
                  <li>הפנייה תחזור ל״ממתינה לשיבוץ״ אם מרצה אחר כבר אישר את המועד, ואחרת ל״ממתינה לתשובות מרצים״</li>
                  <li>למרצים אחרים לא נשלח שום דבר. אחרי הביטול אפשר לפנות אליהם שוב</li>
                </ul>
              </DialogDescription>
            </DialogHeader>

            <div>
              <label className={label}>סיבת הביטול <span className="text-destructive">*</span></label>
              <Select value={reason || undefined} onValueChange={setReason} dir="rtl">
                <SelectTrigger className="h-11 rounded-[10px] bg-card text-[15px]"><SelectValue placeholder="בחירת סיבה…" /></SelectTrigger>
                <SelectContent dir="rtl">
                  {RELEASE_REASONS.map((r) => <SelectItem key={r.key} value={r.key} className="text-[15px]">{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={RELEASE_LIMITS.note} placeholder="פירוט (לא חובה) — נשמר בתיעוד הפנייה בלבד" className="mt-2 h-10 text-[14px]" />
            </div>

            {/* מרצה שנמחק — אין למי לשלוח הודעה או מייל, אז לא מציגים אותם (הנוסח ברירת המחדל נשמר בתיעוד בלבד). */}
            {!removed && (<>
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="text-[14px] font-semibold text-foreground">ההודעה ל{name}</div>
              <Input value={text.title} onChange={(e) => setText((t) => ({ ...t, title: e.target.value }))} maxLength={RELEASE_LIMITS.title} className="h-10 bg-card text-[14px] font-semibold" aria-label="כותרת ההודעה" />
              <Textarea value={text.message} onChange={(e) => setText((t) => ({ ...t, message: e.target.value }))} maxLength={RELEASE_LIMITS.message} rows={4} className="bg-card text-[14px] leading-relaxed" aria-label="תוכן ההודעה" />
              <p className="text-[12.5px] text-muted-foreground">הסיבה לא מופיעה בהודעה. אפשר לערוך את הנוסח לפני השליחה</p>
            </div>

            <label className={`flex items-start gap-2.5 text-[14px] leading-relaxed ${noEmail ? "text-muted-foreground" : "text-foreground"}`}>
              <Checkbox checked={calendar} onCheckedChange={(v) => setCalendar(v === true)} disabled={noEmail} className="mt-0.5" />
              <span>
                לשלוח ל{name} גם מייל עם ביטול ליומן
                <span className="block text-[12.5px] text-muted-foreground">
                  {noEmail ? "למרצה אין כתובת מייל" : "מתאים אם נשלח לו זימון ליומן. רוב תוכנות היומן מסירות את האירוע לפי המייל הזה"}
                </span>
              </span>
            </label>
            </>)}

            <DialogFooter className="gap-2 border-t border-border pt-5 sm:justify-start">
              <button type="button" onClick={submit} disabled={!ready} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-destructive px-4 text-[14px] font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Repeat className="h-4 w-4" />}
                לבטל את השיבוץ
              </button>
              <button type="button" onClick={onClose} disabled={busy} className="btn-ghost h-11 px-4 text-[14px]">חזרה</button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
