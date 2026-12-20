// השלמה יומית מול מאנדי: העדכונים ממאנדי מגיעים מיד (webhook), וזו רשת ביטחון למקרה שעדכון פוספס.
// רצה ברקע כשמנהל פותח את הלוח, לכל היותר פעם ביממה, ורק בדפדפן שכבר הריץ סנכרון ידני ואישר אותו —
// כך שהסנכרון הראשון (שיוצר פניות מהבורד) תמיד עובר דרך התצוגה המקדימה.
import { syncInquiriesWithMonday, syncLecturersWithMonday } from "@/lib/monday-fns";
import { liveSync } from "@/lib/monday/live";

// kind: "inquiries" (בורד מכירת הרצאות) או "lecturers" (בורד המרצים) — כל אחד נספר בנפרד.
const keyOf = (kind) => `restart:monday-synced-at:${kind}`;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function markMondaySynced(kind, now = Date.now()) {
  try { localStorage.setItem(keyOf(kind), String(now)); } catch { /* דפדפן בלי אחסון — אין השלמה יומית */ }
}

export function catchUpDue(kind, now = Date.now()) {
  let last = 0;
  try { last = Number(localStorage.getItem(keyOf(kind)) || 0); } catch { return false; }
  return last > 0 && now - last >= DAY_MS;
}

const RUN = {
  inquiries: async (origin) => {
    const r = await syncInquiriesWithMonday({ data: { origin } });
    return [...r.rejected, ...r.failed];
  },
  lecturers: async (origin) => {
    const r = await syncLecturersWithMonday({ data: { origin } });
    return [...r.pulled.failed, ...r.pushed.failed];
  },
};

// מחזיר את הבעיות שנמצאו (אם היו), או null כשלא היה צורך לרוץ.
export async function runDailyCatchUp(origin, now = Date.now()) {
  if (!liveSync.inbound) return null; // כבוי זמנית יחד עם העדכונים הנכנסים (ראו monday/live.js).
  const due = Object.keys(RUN).filter((kind) => catchUpDue(kind, now));
  if (!due.length) return null;
  due.forEach((kind) => markMondaySynced(kind, now)); // גם אם נכשל — לא מנסים שוב בכל טעינה של הלוח.
  const problems = await Promise.all(due.map((kind) => RUN[kind](origin).catch((e) => [{ name: "מאנדי", message: e?.message || "ההשלמה נכשלה" }])));
  return problems.flat();
}
