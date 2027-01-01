// ── תגית "בעיה בסנכרון" (החלטה 28.12): מה מוצג כשיש בעיה בסנכרון של רשומה עם Monday. ──
// בכותרת של פנייה, כרטיס לקוח וכרטיס מרצה. אדום: הסנכרון נכשל. כתום: שינוי שלא עבר (שדה מוחזק).
// אין בעיה ← אין תגית. כאן רק הכללים (בלי React), כדי שאפשר לבדוק אותם. התגית עצמה: MondaySyncTag.
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { holdText } from "@/lib/monday/sync/hold-text";

const ISRAEL = "Asia/Jerusalem";
const dmy = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
const boardName = (key) => MONDAY_BOARD_NAMES[key] || key;

// היום בשעון ישראל: YYYY-MM-DD.
export const israelDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: ISRAEL }).format(now);

// מתי סונכרן לאחרונה, בשעון ישראל: "לפני 5 דקות" / "היום 14:32" / "אתמול 09:10" / "27/12 10:00".
export function syncedText(iso, now = new Date()) {
  const t = Date.parse(iso || "");
  if (!Number.isFinite(t)) return "";
  const minutes = Math.round((now.getTime() - t) / 60000);
  if (minutes >= 0 && minutes < 1) return "עכשיו";
  if (minutes >= 1 && minutes < 60) return minutes === 1 ? "לפני דקה" : `לפני ${minutes} דקות`;
  const day = israelDay(new Date(t));
  const hm = new Intl.DateTimeFormat("en-GB", { timeZone: ISRAEL, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(t));
  if (day === israelDay(now)) return `היום ${hm}`;
  if (day === israelDay(new Date(now.getTime() - 86400000))) return `אתמול ${hm}`;
  return `${dmy(day).slice(0, 5)} ${hm}`;
}

// הסנכרון האחרון של הרשומה: המאוחר מבין הבורדים (מזיכרון הסנכרון). null אם לא סונכרנה.
export const lastSyncedAt = (links = []) =>
  links.map((b) => b?.syncedAt).filter(Boolean).sort().at(-1) || null;

// כמה שניות נשארו לנעילה של "סנכרון עכשיו". at — מתי לחצו (ms). 0 — אפשר ללחוץ.
export function lockLeft(at, lockMs, now = Date.now()) {
  const t = Number(at);
  if (!Number.isFinite(t) || t <= 0 || !(lockMs > 0)) return 0;
  return Math.max(0, Math.ceil((t + lockMs - now) / 1000));
}

// הבעיות בסנכרון של הרשומה. links — השורות של "פתיחה ב-Monday", עם מצב הסנכרון השמור (syncError);
// run — התוצאה של "סנכרון עכשיו" בעמוד הזה (או null). בורד שהופיע בתוצאה — לפי התוצאה (היא העדכנית).
// סנכרון שרץ אחרי התוצאה הזו (למשל אחרי שמירה נוספת) גובר עליה: שגיאה חדשה מוצגת, וכשלון שכבר עבר לא.
// שדות מוחזקים ידועים רק מריצה (הם לא נשמרים), ולכן מופיעים רק אחרי "סנכרון עכשיו".
// מחזיר null כשאין בעיה. אחרת: tone, title, lines (לכל שורה הבורד שלה, אם ידוע), last, ו-boards לקישורי "פתיחה ב-Monday".
export function syncProblem({ links = [], run = null, now = new Date() } = {}) {
  const lines = [];
  const fromRun = new Set();
  const savedOf = new Map(links.map((b) => [b?.key, b]));
  const after = (iso) => Boolean(run?.at && iso && String(iso) > String(run.at));
  if (run?.error) lines.push({ text: run.error, red: true });
  for (const b of run?.boards || []) {
    // הבורד מושבת: לא נוסה כלום, ולכן השגיאה השמורה (links) עדיין העדכנית.
    if (b.status === "paused") continue;
    const saved = savedOf.get(b.board);
    if (after(saved?.syncErrorAt) || (after(saved?.syncedAt) && !saved.syncError && (b.status === "failed" || b.unsent))) continue;
    fromRun.add(b.board);
    if (b.status === "failed") lines.push({ text: `${boardName(b.board)}: ${b.error || "הסנכרון נכשל"}`, red: true, board: b.board });
    // הפריט סונכרן, חוץ מערך שלא נכתב ל-Monday (שם: "שגיאת סנכרון"). אותו טקסט של הבעיה השמורה.
    if (b.unsent) lines.push({ text: `${boardName(b.board)}: ${b.unsent}`, red: true, board: b.board });
    for (const h of b.heldNotable || []) {
      lines.push({ text: `${boardName(b.board)} · ${h.label ? `${h.label}: ` : ""}${holdText(h.reason)}${h.message ? ` (${h.message})` : ""}`, red: false, board: b.board });
    }
  }
  for (const e of run?.propagation?.errors || []) lines.push({ text: `העברה לבורדים האחרים: ${e}`, red: true });
  for (const b of links) {
    if (!b?.syncError || fromRun.has(b.key)) continue;
    lines.push({ text: `${boardName(b.key)}${b.name ? ` (${b.name})` : ""}: ${b.syncError}`, red: true, board: b.key });
  }
  if (!lines.length) return null;
  const n = lines.length;
  const last = lastSyncedAt(links);
  // "פתיחה ב-Monday" בחלון: הבורדים שיש בהם בעיה ויש להם פריט מקושר.
  const problemBoards = new Set(lines.map((l) => l.board).filter(Boolean));
  const boards = links.filter((b) => b?.url && problemBoards.has(b.key)).map((b) => ({ key: b.key, label: b.label || boardName(b.key), url: b.url }));
  return {
    tone: lines.some((l) => l.red) ? "red" : "amber",
    title: `${n === 1 ? "בעיה אחת" : `${n} בעיות`} בסנכרון עם Monday`,
    lines,
    last: last ? syncedText(last, now) : "",
    boards,
  };
}
