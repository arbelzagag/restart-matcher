// ── זיכרון הסנכרון השוטף: שורות בישות MondaySyncState, לפי board_key. נקרא ונכתב רק מהשרת. ──
// הזיכרון מתחלק לחלקים (שורה לכל חלק, עד memoryPartChars תווים), כי לשדה טקסט ב-Base44 יש גודל מקסימלי.
// אם הישות לא קיימת (או נמחקה בפרסום מבראנץ' אחר), הסנכרון ממשיך בלי זיכרון: available: false.
// זה לא נתון עסקי (לא בסכמה), ולכן נכתב ישירות ולא דרך saveRecord.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { encodeMemoryParts, memoryFromRows } from "@/lib/monday/sync/plan";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const MAX_ROWS = 200;
const errorText = (error) => String(error?.message || error).slice(0, 200);

export async function loadMemory(service, boardKey, config = MONDAY_SYNC) {
  let rows;
  try {
    rows = rowsOf(await service.entities[config.stateEntity].filter({ board_key: boardKey }, { limit: MAX_ROWS }));
  } catch (error) {
    return { available: false, error: errorText(error) };
  }
  if (rows.length >= MAX_ROWS) return { available: false, error: "יותר מדי שורות זיכרון לבורד הזה" };
  const rowIds = rows.map((r) => r.id);
  const got = memoryFromRows(rows);
  // זיכרון חלקי: לא זמין לתכנון, אבל השורות ידועות — השמירה הבאה מחליפה אותן (repairable).
  if (!got.ok) return { available: false, repairable: true, rowIds, error: got.error };
  return { available: true, rowIds, syncedAt: got.syncedAt, parts: got.parts, memory: got.memory };
}

export async function saveMemory(service, boardKey, loaded, memory, fields, config = MONDAY_SYNC) {
  if (!loaded?.available && !loaded?.repairable) return { saved: false, reason: "unavailable" };
  const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const parts = encodeMemoryParts(memory, fields, { maxChars: config.memoryPartChars, run });
  if (parts.some((p) => p.length > config.memoryPartChars)) return { saved: false, reason: "error", error: "חלק בזיכרון גדול מהמותר" };
  const synced_at = new Date().toISOString();
  const E = service.entities[config.stateEntity];
  const ids = loaded.rowIds || [];
  try {
    // קודם כותבים את כל החלקים (על השורות הקיימות, ואז חדשות). שמירה שנקטעה באמצע נקראת כ"חלקית", ולא כזיכרון.
    for (let i = 0; i < parts.length; i++) {
      const data = { board_key: boardKey, state: parts[i], pairs: memory.size, synced_at };
      if (i < ids.length) await E.update(ids[i], data);
      else await E.create(data);
    }
  } catch (error) {
    return { saved: false, reason: "error", error: errorText(error) };
  }
  // שורות עודפות משמירה קודמת. אם המחיקה נכשלת, הן חלק משמירה ישנה שאינה שלמה, ולכן לא נקראות.
  let leftover = 0;
  for (const id of ids.slice(parts.length)) await E.delete(id).catch(() => leftover++);
  return { saved: true, pairs: memory.size, parts: parts.length, bytes: parts.reduce((n, p) => n + p.length, 0), leftover };
}
