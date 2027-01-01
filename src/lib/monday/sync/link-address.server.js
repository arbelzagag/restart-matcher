// ── כתובת הקישור בעמודת "base44" של פריטים קיימים. ──
// הכתובת נקבעת ב-MONDAY_LINK.baseUrl. פריט שהקישור שלו מוביל לאותה רשומה בכתובת אחרת (למשל התצוגה המקדימה של בראנץ'
// שכבר נמחק) מתעדכן לכתובת שבהגדרות. הרשומה שבקישור לא משתנה, ולכן הזיווג בין הפריט לרשומה נשאר כמו שהוא.
// רץ מהריצה המתוזמנת (tick.server): פעם אחת לכל בורד, ושוב רק אם הכתובת בהגדרות משתנה. תא ריק, או קישור שאינו
// לרשומה של הבורד הזה — לא נוגעים בו.
import { listShadowItems, writeLinkColumns } from "@/lib/monday/client.server";
import { MONDAY_LINK } from "@/lib/monday/link/config";
import { linkBase, linkValue } from "@/lib/monday/link/plan";
import { blank, parseJson, recordIdFromLink } from "@/lib/monday/shadow/values";
import { MONDAY_SYNC } from "@/lib/monday/sync/config";

const errText = (error) => String(error?.message || error).slice(0, 300);
const originOf = (url) => {
  try {
    return new URL(String(url)).origin;
  } catch {
    return null;
  }
};

// הפריטים שהכתובת שלהם צריכה להתעדכן. טהור.
export function staleLinks(items, target, base) {
  const out = [];
  for (const item of items || []) {
    const cell = (item.column_values || []).find((c) => c.id === target.linkColumn);
    const recordId = cell ? recordIdFromLink(cell, target.route) : null;
    if (!recordId) continue;
    const value = parseJson(cell.value);
    if (originOf(value?.url) === base) continue;
    out.push({ itemId: String(item.id), link: linkValue(base, target, recordId, blank(value?.text) ? MONDAY_LINK.text : String(value.text)) });
  }
  return out;
}

// targets: [{ key, push }]. state: מה כבר נעשה, מהריצה הקודמת — { [בורד]: { base, at } } או { error, retryAt }.
// מחזיר את המצב החדש, סיכום לבורדים שנגעו בהם, והבעיות. נגמר הזמן — ממשיכים בריצה הבאה.
export async function refreshLinkAddresses(targets, state, { started = Date.now(), now = Date.now(), config = MONDAY_LINK } = {}) {
  const next = { ...(state || {}) };
  const boards = {};
  const problems = [];
  const base = config.baseUrl ? linkBase(config) : null;
  if (!base) return { state: next, boards, problems };
  const timeLeft = () => Date.now() - started < MONDAY_SYNC.timeBudgetMs;
  for (const { key, push } of targets) {
    const was = next[key];
    if (was?.base === base || (Date.parse(was?.retryAt || "") || 0) > now) continue;
    if (!timeLeft()) break;
    const out = { updated: 0, waiting: 0 };
    boards[key] = out;
    try {
      const { items, truncated } = await listShadowItems(push.boardId, [push.linkColumn]);
      const todo = staleLinks(items, push, base);
      out.waiting = todo.length;
      while (out.waiting && timeLeft()) {
        const part = todo.slice(out.updated, out.updated + config.refreshBatch);
        await writeLinkColumns(push.boardId, push.linkColumn, part);
        out.updated += part.length;
        out.waiting -= part.length;
      }
      if (out.waiting) break;
      if (truncated) throw new Error("הקריאה נעצרה במגבלה, וחלק מהקישורים לא נבדקו");
      next[key] = { base, at: new Date(now).toISOString() };
    } catch (error) {
      out.error = errText(error);
      problems.push(`כתובת הקישורים, ${key}: ${out.error}`);
      next[key] = { error: out.error, retryAt: new Date(now + config.refreshRetryMs).toISOString() };
    }
  }
  return { state: next, boards, problems };
}
