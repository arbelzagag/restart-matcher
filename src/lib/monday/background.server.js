// ── ריצה ברקע מכל מסך (רכיב זמני, 29.12): ההגנה בשרת בין משתמשים. ──
// לפני כל משיכה מ-n8n: אם מישהו (כל משתמש) התחיל משיכה בשניות האחרונות — מדלגים. אחרת רושמים את הזמן ומושכים.
// הסימן: שורה ב-MondaySyncItem עם board_key "_poll" (כמו "_tick" של הריצה הרגילה). אין בה ערכים.
// גם אם שתי משיכות עוברות את הבדיקה באותו רגע: n8n מסמן שורות כנקראו, היומן מזהה התראות כפולות,
// וסנכרון כפול של פריט כותב את אותו ערך — קריאה מיותרת, בלי נזק.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { guardMs } from "@/lib/monday/sync/interval";
import { MONDAY_BACKGROUND } from "@/lib/monday/background";

export const POLL_KEY = "_poll";
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// true — המשיכה הזו תפסה את התור; false — משיכה אחרת התחילה זה עתה.
export async function claimPoll(service, { now = Date.now(), config = MONDAY_BACKGROUND } = {}) {
  const E = service.entities[MONDAY_SYNC.itemEntity];
  const rows = rowsOf(await E.filter({ board_key: POLL_KEY }, { limit: 10 }));
  rows.sort((a, b) => String(b.synced_at || "").localeCompare(String(a.synced_at || "")));
  // כמה שורות (שתי משיכות ראשונות במקביל) — נשארת העדכנית.
  for (const extra of rows.slice(1)) await E.delete(extra.id).catch(() => null);
  const row = rows[0] || null;
  const last = Date.parse(row?.synced_at || "") || 0;
  if (row && now - last < guardMs(config.pollEverySec * 1000)) return false;
  const claim = { board_key: POLL_KEY, record_id: POLL_KEY, synced_at: new Date(now).toISOString() };
  if (row) await E.update(row.id, claim);
  else await E.create(claim);
  return true;
}
