import { daysUntil } from "./next-action";

const dmy = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
const weekday = (d) => new Date(`${String(d).slice(0, 10)}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", timeZone: "UTC" });

// ״יום רביעי, 20/01/2027״
export const dayDate = (d) => (d ? `${weekday(d)}, ${dmy(d)}` : "");

// ספירה לאחור עד ההרצאה — טקסט ומצב. אדום (past) רק אחרי שהמועד עבר בלי סימון; 3 ימים ומטה — soon.
export const SOON_DAYS = 3;
export function countdownOf(date, time) {
  if (!date) return null;
  const d = daysUntil(date);
  const at = time ? ` ב־${time}` : "";
  if (d < 0) return { text: "המועד עבר", tone: "past" };
  if (d === 0) return { text: `היום${at}`, tone: "today" };
  if (d === 1) return { text: `מחר${at}`, tone: "soon" };
  return { text: d === 2 ? "בעוד יומיים" : `בעוד ${d} ימים`, tone: d <= SOON_DAYS ? "soon" : "far" };
}
