// ── "דורש תשומת לב" בפנייה (28.12): כל מה שצריך לטפל בו — ברשימה אחת, מתחת לאייקון אחד בכותרת. ──
// red — דחוף: המועד עבר, סנכרון עם Monday שנכשל. amber — תזכורת או טיפול: המועד מתקרב, איש קשר לבדיקה,
// מועד לשליחה למרצים, מעקב שהגיע מועדו, שדות שלא עברו ל-Monday. אין פריטים ← אין אייקון.
// כאן רק הכללים (בלי React), כדי שאפשר לבדוק אותם. מקור יחיד לכל פריט — התיבות בעמוד נשארות במקומן, והפריט מפנה אליהן.
import { daysUntil } from "@/lib/next-action";
import { fmtNaive } from "@/lib/customer-activity";
import { resendTargets } from "@/lib/date-resend";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { holdText } from "@/lib/monday/sync/hold-text";

// הסדר ברשימה: אדום קודם, ובתוך כל צבע — לפי הסדר כאן.
export const ATTENTION_ORDER = ["date", "monday", "contact_review", "date_resend", "followup"];
// תזכורת מועד: עד כמה ימים לפני (כמו התגית שהייתה בכותרת).
export const SOON_DAYS = 3;

const dmy = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
const ISRAEL = "Asia/Jerusalem";

// היום בשעון ישראל: YYYY-MM-DD (מועדי המעקב נשמרים בשעון ישראל, בלי אזור זמן).
export const israelDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: ISRAEL }).format(now);

// מועד ההרצאה: עבר (אדום), היום / מחר / בעוד עד 3 ימים (כתום). פנייה חדשה, סגורה או שהסתיימה — בלי.
export function dateItem({ date, time, stageNum, isNew, closed }) {
  if (isNew || closed || !date || stageNum >= 6) return null;
  const d = daysUntil(date);
  if (!Number.isFinite(d) || d > SOON_DAYS) return null;
  const detail = `${stageNum >= 5 ? "מועד ההרצאה" : "מועד מבוקש"}: ${dmy(date)}${time ? ` · ${time}` : ""}`;
  if (d < 0) return { key: "date", tone: "red", title: "המועד עבר", detail };
  const title = d === 0 ? "ההרצאה היום" : d === 1 ? "ההרצאה מחר" : `ההרצאה בעוד ${d} ימים`;
  return { key: "date", tone: "amber", title, detail };
}

// איש קשר לבדיקה (משויך כרגע ללקוח אחר): ההחלטה בתיבה שבראש הפנייה.
export function contactReviewItem(opportunity) {
  if (!opportunity?.contactReview) return null;
  return {
    key: "contact_review",
    tone: "amber",
    title: "איש הקשר דורש בדיקה",
    detail: opportunity.contactReviewNote || "איש הקשר משויך כרגע ללקוח אחר",
    action: { kind: "scroll", target: "contact-review", label: "מעבר לבדיקה" },
  };
}

// מרצים שקיבלו בקשה למועד אחר או בלי מועד — אותו כלל כמו התיבה באזור המרצים (date-resend).
// shown: אזור המרצים מוצג (לפני שיבוץ, בפנייה פתוחה) — אחרת אין תיבה שאפשר לשלוח ממנה.
export function dateResendItem({ opportunity, shown }) {
  if (!shown || !opportunity) return null;
  const live = (opportunity.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  const n = resendTargets(live, opportunity.date, opportunity.time).length;
  if (!n) return null;
  return {
    key: "date_resend",
    tone: "amber",
    title: "לשלוח למרצים את המועד המעודכן",
    detail: n === 1 ? "מרצה אחד קיבל בקשה למועד אחר או בלי מועד" : `${n} מרצים קיבלו בקשה למועד אחר או בלי מועד`,
    action: { kind: "scroll", target: "date-resend", label: "מעבר לשליחה" },
  };
}

// מעקב שהגיע מועדו: היום — "מעקב להיום"; יום שעבר — "מעקב באיחור". at: YYYY-MM-DDTHH:mm:00 בשעון ישראל.
export function followupItem(followup, today = israelDay()) {
  if (!followup?.at) return null;
  const day = String(followup.at).slice(0, 10);
  if (day > today) return null;
  return {
    key: "followup",
    tone: "amber",
    title: day < today ? "מעקב באיחור" : "מעקב להיום",
    detail: `נקבע ל־${fmtNaive(String(followup.at))}${followup.action ? ` · ${followup.action}` : ""}`,
    action: { kind: "clear_followup", label: "סיום מעקב" },
  };
}

const boardName = (key) => MONDAY_BOARD_NAMES[key] || key;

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

// בעיות בסנכרון עם Monday. links — השורות של "פתיחה ב-Monday", עם מצב הסנכרון השמור (syncError);
// run — התוצאה של "סנכרן עכשיו" בעמוד הזה (או null). בורד שהופיע בתוצאה — לפי התוצאה (היא העדכנית).
// שדות מוחזקים ידועים רק מריצה (הם לא נשמרים), ולכן מופיעים רק אחרי "סנכרן עכשיו".
export function mondayItem({ links = [], run = null, now = new Date() } = {}) {
  const lines = [];
  const fromRun = new Set();
  if (run?.error) lines.push({ text: run.error, red: true });
  for (const b of run?.boards || []) {
    fromRun.add(b.board);
    if (b.status === "failed") lines.push({ text: `${boardName(b.board)}: ${b.error || "הסנכרון נכשל"}`, red: true });
    for (const h of b.heldNotable || []) {
      lines.push({ text: `${boardName(b.board)} · ${h.label ? `${h.label}: ` : ""}${holdText(h.reason)}${h.message ? ` (${h.message})` : ""}`, red: false });
    }
  }
  for (const e of run?.propagation?.errors || []) lines.push({ text: `העברה לבורדים האחרים: ${e}`, red: true });
  for (const b of links) {
    if (!b?.syncError || fromRun.has(b.key)) continue;
    lines.push({ text: `${boardName(b.key)}${b.name ? ` (${b.name})` : ""}: ${b.syncError}`, red: true, url: b.url || null });
  }
  if (!lines.length) return null;
  const n = lines.length;
  const last = lastSyncedAt(links);
  return {
    key: "monday",
    tone: lines.some((l) => l.red) ? "red" : "amber",
    title: `${n === 1 ? "בעיה אחת" : `${n} בעיות`} בסנכרון עם Monday`,
    lines,
    note: last ? `סונכרן לאחרונה: ${syncedText(last, now)}` : "",
    action: { kind: "sync", label: "סנכרן עכשיו" },
  };
}

// כל הפריטים, ממוינים: אדום קודם, ואז לפי ATTENTION_ORDER.
export function sortAttention(items) {
  const rank = (it) => (it.tone === "red" ? 0 : 1) * 100 + ATTENTION_ORDER.indexOf(it.key);
  return items.filter(Boolean).sort((a, b) => rank(a) - rank(b));
}

// הצבע של האייקון: אדום אם יש פריט אדום, אחרת כתום. null — אין פריטים.
export const attentionTone = (items = []) => (!items.length ? null : items.some((it) => it.tone === "red") ? "red" : "amber");
