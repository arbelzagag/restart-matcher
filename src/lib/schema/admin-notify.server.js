// התראות לצוות (פעמון ההתראות של ניר): פנייה חדשה, תשובת מרצה, מרצה שחזר בו, הרצאה שהסתיימה ותזכורת מעקב.
// כל אירוע נשמר פעם אחת לפי event_key — הרצה חוזרת לא יוצרת כפילות. כשל בהתראה לא מבטל את הפעולה עצמה.

import { nowIL } from "@/lib/il-time";

export { nowIL };

export async function notifyAdmins(save, { kind, opportunityId, lecturerId, answer, note, eventAt, key }) {
  return save({
    entity: "AdminNotification",
    data: {
      kind,
      opportunity_id: opportunityId,
      lecturer_id: lecturerId || null,
      answer: answer || null,
      note: note || null,
      event_at: eventAt || nowIL(),
      event_key: key,
    },
  }).catch(() => null);
}

// תשובת מרצה מתוך האפליקציה (לא של מנהל בשמו ולא של המערכת): ״ענה״ או ״חזר בו״ מאישור קודם.
export function lecturerAnswerEvent({ record, before, changed, actor }) {
  if (!changed("availability_request_status") || !actor?.lecturerId || actor.isAdmin || actor.system) return null;
  const now = record.availability_request_status;
  const was = before?.availability_request_status;
  if (was === "available" && now !== "available") return { kind: "lecturer_withdrew", answer: now };
  if (now === "available" || now === "unavailable") return { kind: "lecturer_answered", answer: now };
  return null;
}
