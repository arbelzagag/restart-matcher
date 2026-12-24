// ── זיכרון הסנכרון השוטף: שורה אחת לכל בורד בישות MondaySyncState. נקרא ונכתב רק מהשרת. ──
// אם הישות לא קיימת (או נמחקה בפרסום מבראנץ' אחר), הסנכרון ממשיך בלי זיכרון: available: false.
// זה לא נתון עסקי (לא בסכמה), ולכן נכתב ישירות ולא דרך saveRecord.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { decodeMemory, encodeMemory } from "@/lib/monday/sync/plan";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export async function loadMemory(service, boardKey, config = MONDAY_SYNC) {
  try {
    const rows = rowsOf(await service.entities[config.stateEntity].filter({ board_key: boardKey }, { limit: 2 }));
    if (rows.length > 1) return { available: false, error: "יותר משורת זיכרון אחת לבורד הזה" };
    const row = rows[0] || null;
    return { available: true, rowId: row?.id || null, syncedAt: row?.synced_at || null, memory: row ? decodeMemory(row.state) : new Map() };
  } catch (error) {
    return { available: false, error: String(error?.message || error).slice(0, 200) };
  }
}

export async function saveMemory(service, boardKey, loaded, memory, fields, config = MONDAY_SYNC) {
  if (!loaded?.available) return { saved: false, reason: "unavailable" };
  const data = { board_key: boardKey, state: encodeMemory(memory, fields), pairs: memory.size, synced_at: new Date().toISOString() };
  try {
    const E = service.entities[config.stateEntity];
    if (loaded.rowId) await E.update(loaded.rowId, data);
    else await E.create(data);
    return { saved: true, pairs: memory.size, bytes: data.state.length };
  } catch (error) {
    return { saved: false, reason: "error", error: String(error?.message || error).slice(0, 200) };
  }
}
