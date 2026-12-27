const dmy = (d) => d.split("-").reverse().join("/");

// אישור הזמינות הפעיל של מרצה לפנייה.
export const approvalOf = (o, lecturerId) =>
  (o?.invited || []).find((r) => r.lecturerId === lecturerId && r.status === "approved" && r.sendStatus !== "draft") || null;

// המועד שאליו ניתן האישור — נשמר בבקשה בעת השליחה (או בעת אישור מועד חלופי).
export const slotText = (r) => (r?.proposedDate ? [dmy(r.proposedDate), r.proposedTime].filter(Boolean).join(" · ") : "");

// אישור תקף רק למועד הנוכחי של הפנייה. בקשה בלי מועד שמור (מועד פתוח) — ״מעוניין/ת״ בלבד, לא אישור לשיבוץ.
export function approvalValid(r, o) {
  if (!r) return false;
  if (!r.proposedDate) return false;
  return r.proposedDate === o.date && (!r.proposedTime || !o.time || r.proposedTime === o.time);
}