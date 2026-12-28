import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { OTHER } from "@/lib/answer-reasons";
import ReasonChips from "@/components/admin/reasons/ReasonChips";
import useReasonLists from "@/components/admin/reasons/useReasonLists";

// ערוצים שבהם ניר מתעד תשובה בשם המרצה (״אפליקציה״ שמור לתשובה של המרצה עצמו).
export const RECORD_CHANNEL_OPTIONS = [
  { value: "phone", label: "טלפון" },
  { value: "whatsapp", label: "וואטסאפ" },
  { value: "meeting", label: "פגישה" },
  { value: "other", label: "אחר" },
];

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

function Chip({ on, tone = "ok", onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "min-h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
        !on && "border-border bg-card text-foreground hover:border-primary/40",
        on && tone === "ok" && "border-primary bg-accent text-primary",
        on && tone === "no" && "border-signal-declined bg-signal-declined/10 text-signal-declined"
      )}
    >
      {children}
    </button>
  );
}

// חלון ״תיעוד תשובה מהמרצה״ — שכבת הבטיחות השנייה והשלישית (הראשונה: הפעולה נמצאת בתפריט ⋯).
// מציג על מה מאשרים (פנייה, מועד, מרצה), ובלי סימון תיבת האישור אין שמירה.
// direct — שיבוץ ישיר: למרצה לא נשלחה בקשה, ולכן התשובה היא תמיד ״זמין״ והשמירה ממשיכה לשיבוץ.
// assignOnly — שיבוץ ישיר למרצה שכבר קיבל בקשה: אותו מסלול (״זמין״ קבוע, ממשיכים לשיבוץ), על הבקשה הקיימת.
// הניסוח בחלון בלי פנייה בזכר/נקבה.
// onSave({ outcome, channel, assign }) → true כשנשמר (החלון נסגר), false כשנכשל (החלון נשאר פתוח).
// onSave({ outcome, channel, assign, date, time }) — date/time רק כשבפנייה עוד אין מועד (נשמרים בפנייה).
export default function RecordAnswerDialog({ open, onOpenChange, lecturerName, org, date, time, direct = false, assignOnly = false, allowDecline = true, onSave }) {
  const [channel, setChannel] = useState("phone");
  const [outcome, setOutcome] = useState("available");
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(null);
  const [slot, setSlot] = useState({ date: "", time: "" });
  // ״אין זמינות״: למה (לא חובה), לדוחות.
  const [reason, setReason] = useState("");
  const [reasonNote, setReasonNote] = useState("");
  const { decline } = useReasonLists();
  // בלי מועד בפנייה — ממלאים אותו כאן (ניר בדיוק סגר אותו בשיחה). חובה רק לאישור ״זמין״.
  const needSlot = !date || !time;
  // ״זמין״ קבוע — שיבוץ ישיר, עם בקשה או בלי.
  const fixed = direct || assignOnly;

  // כל פתיחה מתחילה נקייה — האישור לא נשאר מסומן מפעם קודמת.
  useEffect(() => {
    if (!open) return;
    setChannel("phone");
    setOutcome("available");
    setChecked(false);
    setError("");
    setSaving(null);
    setSlot({ date: "", time: "" });
    setReason("");
    setReasonNote("");
  }, [open]);

  const save = async (assign) => {
    if (!checked) {
      setError("יש לסמן את האישור לפני השמירה");
      return;
    }
    const yes = fixed || outcome === "available";
    if (yes && needSlot && (!slot.date || !slot.time)) {
      setError("יש למלא תאריך ושעה להרצאה");
      return;
    }
    setSaving(assign ? "assign" : "save");
    const why = !yes && reason ? { declineReason: reason, ...(reason === OTHER && reasonNote.trim() ? { declineNote: reasonNote.trim() } : {}) } : {};
    const ok = await onSave({ outcome: yes ? "available" : outcome, channel, assign, ...(yes && needSlot ? slot : {}), ...why });
    setSaving(null);
    if (ok) onOpenChange(false);
  };

  const available = fixed || outcome === "available";
  const name = lecturerName || "המרצה";

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent dir="rtl" className="max-w-md text-right">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>{fixed ? `שיבוץ ישיר: ${name}` : `תיעוד תשובה: ${name}`}</DialogTitle>
          <DialogDescription>
            {direct
              ? "לא נשלחה בקשת זמינות. הזמינות נרשמת כאילו התקבלה דרך המערכת, ולא נשלחת הודעה."
              : fixed
                ? "הזמינות נרשמת על הבקשה שכבר נשלחה, כאילו התקבלה דרך המערכת. לא נשלחת הודעה."
                : "התשובה נרשמת כאילו התקבלה דרך המערכת. לא נשלחת הודעה על הסימון."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1 rounded-lg bg-muted/60 px-3 py-2 text-[13px]">
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">פנייה</span><span className="truncate font-semibold">{org || "פנייה"}</span></div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">מועד</span>
              <span className="font-semibold tabular-nums">{date ? `${fmt(date)}${time ? ` · ${time}` : ""}` : "טרם נקבע"}</span>
            </div>
          </div>

          {needSlot && available && (
            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-muted-foreground">מתי ההרצאה? (יישמר בפרטי ההזמנה)</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  aria-label="תאריך ההרצאה"
                  value={slot.date}
                  onChange={(e) => setSlot((v) => ({ ...v, date: e.target.value }))}
                  className="h-10 rounded-lg border border-border bg-card px-3 text-[16px] tabular-nums"
                />
                <input
                  type="time"
                  aria-label="שעת ההרצאה"
                  value={slot.time}
                  onChange={(e) => setSlot((v) => ({ ...v, time: e.target.value }))}
                  className="h-10 rounded-lg border border-border bg-card px-3 text-[16px] tabular-nums"
                />
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-[12.5px] font-semibold text-muted-foreground">איך התקבלה התשובה?</p>
            <div className="flex flex-wrap gap-1.5">
              {RECORD_CHANNEL_OPTIONS.map((c) => (
                <Chip key={c.value} on={channel === c.value} onClick={() => setChannel(c.value)}>{c.label}</Chip>
              ))}
            </div>
          </div>

          {!fixed && (
            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-muted-foreground">מה הייתה התשובה?</p>
              <div className="flex flex-wrap gap-1.5">
                <Chip on={outcome === "available"} onClick={() => setOutcome("available")}>יש זמינות במועד</Chip>
                {allowDecline && <Chip tone="no" on={outcome === "unavailable"} onClick={() => setOutcome("unavailable")}>אין זמינות</Chip>}
              </div>
            </div>
          )}

          {!fixed && outcome === "unavailable" && (
            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-muted-foreground">למה? (לא חובה)</p>
              <ReasonChips reasons={decline} value={reason} onChange={setReason} size="sm" />
              {reason === OTHER && (
                <input value={reasonNote} onChange={(e) => setReasonNote(e.target.value)} maxLength={300} placeholder="מה הסיבה?" aria-label="פירוט הסיבה" className="mt-2 h-9 w-full rounded-lg border border-border bg-card px-3 text-[14px]" />
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2 text-[13px] font-medium leading-snug">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => { setChecked(e.target.checked); if (e.target.checked) setError(""); }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span>התשובה התקבלה ישירות מ{name}</span>
          </label>
          {error && <p role="alert" className="-mt-1 text-[12px] font-semibold text-destructive">{error}</p>}

          <div className="flex flex-wrap gap-2 pt-1">
            {available && (
              <button type="button" onClick={() => save(true)} disabled={!!saving} className="btn-primary h-10 px-4 text-[14px]">
                {saving === "assign" && <Loader2 className="h-4 w-4 animate-spin" />}
                {fixed ? "המשך לשיבוץ" : "שמירה ושיבוץ"}
              </button>
            )}
            {!fixed && (
              <button type="button" onClick={() => save(false)} disabled={!!saving} className={cn(available ? "btn-secondary" : "btn-primary", "h-10 px-4 text-[14px]")}>
                {saving === "save" && <Loader2 className="h-4 w-4 animate-spin" />}
                שמירה בלבד
              </button>
            )}
            <button type="button" onClick={() => onOpenChange(false)} disabled={!!saving} className="h-10 rounded-lg px-3 text-[14px] font-semibold text-muted-foreground hover:bg-muted">
              ביטול
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
