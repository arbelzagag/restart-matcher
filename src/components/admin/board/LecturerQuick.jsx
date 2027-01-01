import { useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { normalizePhone } from "@/lib/summons";
import { openAvailabilityWhatsApp } from "@/lib/availability-whatsapp";
import { adminNudgeLecturer } from "@/lib/inquiry-fns";
import { actionErrorText } from "@/lib/action-error";

const WA_PATH = "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.45A11.27 11.27 0 0 0 12.05.72C5.8.72.72 5.8.72 12.05c0 2 .52 3.95 1.52 5.66L.62 23.28l5.7-1.5a11.3 11.3 0 0 0 5.73 1.46h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01z";

const ICON_BTN = "grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40";

// וואטסאפ למרצה — אייקון בלבד, בלי מסגרת. פותח צ׳אט עם הודעה מוכנה לעריכה; לא משנה שום סטטוס.
export function WhatsAppIcon({ lecturer, details }) {
  const hasPhone = !!normalizePhone(lecturer?.phone);
  const label = hasPhone ? `וואטסאפ ל${lecturer.name}` : "אין מספר טלפון למרצה";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openAvailabilityWhatsApp(lecturer, details);
      }}
      disabled={!hasPhone}
      title={label}
      aria-label={label}
      className={`${ICON_BTN} text-signal-ok`}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d={WA_PATH} /></svg>
    </button>
  );
}

// תזכורת במערכת — נשלחת רק למרצה של השורה הזו, כהודעה באזור המרצים שלו. מצב הטעינה של כל כפתור נפרד.
export function ReminderBell({ lecturer, opportunityId }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const inApp = !!lecturer?.user_id;
  const label = !inApp ? "למרצה אין משתמש באפליקציה" : sent ? `נשלחה תזכורת ל${lecturer.name}` : `תזכורת במערכת ל${lecturer.name}`;
  const nudge = async (e) => {
    e.stopPropagation();
    setBusy(true);
    const res = await adminNudgeLecturer({ data: { id: opportunityId, lecturerId: lecturer.id } })
      .catch((err) => ({ ok: false, errors: { _form: actionErrorText(err) } }))
      .finally(() => setBusy(false));
    if (res?.ok === false) return toast.error("התזכורת לא נשלחה", { description: Object.values(res.errors || {})[0] });
    setSent(true);
    toast.success(`התזכורת נשלחה ל${res.name}`, { description: "ההודעה מופיעה באזור המרצים" });
  };
  return (
    <button type="button" onClick={nudge} disabled={!inApp || busy || sent || !opportunityId} title={label} aria-label={label} className={`${ICON_BTN} ${sent ? "text-signal-ok" : "text-signal-wait"}`}>
      {busy ? <Loader2 className="h-[17px] w-[17px] animate-spin" aria-hidden="true" /> : sent ? <Check className="h-[17px] w-[17px]" strokeWidth={2.4} aria-hidden="true" /> : <Bell className="h-[17px] w-[17px]" strokeWidth={2.2} aria-hidden="true" />}
    </button>
  );
}

// פרטי ההרצאה להודעת הוואטסאפ — מתוך הפנייה.
export const waDetailsOf = (o) => ({ date: o.date, time: o.time, format: o.format, location: o.location });