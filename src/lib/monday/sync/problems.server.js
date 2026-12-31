// ── בעיות הסנכרון הפתוחות, ברשימה אחת (30.12): למסך "מצב ובעיות" (/settings/monday), ובהמשך לפעמון. קריאה בלבד. ──
// המקור: השגיאות שכבר נשמרות בזיכרון הסנכרון (MondaySyncItem) — אותן שגיאות של התגית "בעיה בסנכרון" — והריצה המתוזמנת.
// בעיה נעלמת מהרשימה לבד, כשהסנכרון הבא של הרשומה מצליח.
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { pushTarget } from "@/lib/monday/push/config";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { MONDAY_PROBLEMS, SYNC_BOARD_KEYS, syncTarget } from "@/lib/monday/sync/config";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { tickStatus } from "@/lib/monday/sync/tick.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const nameOf = (r) => r?.opportunity_title || r?.account_name || r?.full_name || r?.org_name || null;
const newestFirst = (a, b) => String(b.at || "").localeCompare(String(a.at || ""));

async function boardProblems(service, key, max) {
  const target = pushTarget(key);
  const store = await openItemStore(service, key);
  if (!store.ready) throw new Error(store.error || "זיכרון הסנכרון לא זמין");
  // לכל רשומה: השגיאה האחרונה, משורת הפריט או משורת שגיאה בלי פריט (יצירה שנכשלה).
  const byRecord = new Map();
  for (const row of [...store.byItem.values(), ...store.byRecord.values()]) {
    if (!row.last_error) continue;
    const id = String(row.record_id);
    const prev = byRecord.get(id);
    if (!prev || String(row.error_at || "") > String(prev.error_at || "")) byRecord.set(id, row);
  }
  const rows = [...byRecord.values()].sort((a, b) => String(b.error_at || "").localeCompare(String(a.error_at || "")));
  const shown = rows.slice(0, max);
  const ids = shown.map((r) => String(r.record_id));
  const records = ids.length ? rowsOf(await service.entities[target.entity].filter({ id: { $in: ids } }, { limit: ids.length })) : [];
  const recordOf = new Map(records.map((r) => [String(r.id), r]));
  const problems = shown.map((r) => {
    const id = String(r.record_id);
    const record = recordOf.get(id);
    return {
      // מפתח קבוע לבעיה: אותה רשומה באותו בורד — בעיה אחת, גם אם ניסיון נוסף נכשל.
      key: `monday:${key}:${id}`,
      board: key,
      boardName: MONDAY_BOARD_NAMES[key] || key,
      entity: target.entity,
      recordId: id,
      name: nameOf(record),
      inquiryNumber: record?.inquiry_number ?? null,
      // הרשומה נמחקה ב-Base44: "לנסות שוב" מוריד את הבעיה.
      deleted: !record,
      path: record ? `/${target.route}/${id}` : null,
      itemUrl: r.item_id ? mondayItemUrl(target.boardId, String(r.item_id)) : null,
      text: String(r.last_error).slice(0, 300),
      at: r.error_at || null,
    };
  });
  return { problems, count: rows.length };
}

// { problems: [...], counts: { בורד: מספר }, unavailable: [בורדים שלא נקראו], tick: הריצה המתוזמנת אם נכשלה }.
export async function listSyncProblems(service, { boards = SYNC_BOARD_KEYS, config = MONDAY_PROBLEMS } = {}) {
  const open = boards.filter((k) => syncTarget(k)?.enabled && pushTarget(k)?.enabled);
  const out = { problems: [], counts: {}, unavailable: [], tick: null };
  await Promise.all(
    open.map(async (key) => {
      try {
        const { problems, count } = await boardProblems(service, key, config.max);
        out.problems.push(...problems);
        out.counts[key] = count;
      } catch {
        out.unavailable.push(key);
      }
    })
  );
  out.problems.sort(newestFirst);
  const tick = await tickStatus(service).catch(() => null);
  if (tick?.status && tick.status !== "ok") out.tick = { status: tick.status, at: tick.startedAt, text: tick.error || null };
  return out;
}

// מה מתאים לפעמון: בעיות שנשארו פתוחות מספיק זמן. כשהשליחה כבויה (bell: false) — תמיד ריק. עוד לא מחובר לשום שליחה.
export function bellProblems(problems, { now = Date.now(), config = MONDAY_PROBLEMS } = {}) {
  if (!config.bell) return [];
  return problems.filter((p) => now - (Date.parse(p.at || "") || now) >= config.bellAfterMs);
}
