// יומן השינויים בהגדרות: מי שינה, מה ומתי, ומה צריך כדי להחזיר. משותף לכל מסכי ההגדרות (area).
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export async function recordSettingChange(service, { area, action, summary, undo, user }) {
  return service.entities.SettingChange.create({
    area, action, summary, undo_data: JSON.stringify(undo),
    actor_id: user?.id || "", actor_name: user?.full_name || user?.email || "",
  });
}

export async function loadSettingChanges(service, area, limit = 30) {
  const rows = rowsOf(await service.entities.SettingChange.filter({ area }, { sort: "-created_date", limit }));
  return rows.map((r) => ({ id: r.id, action: r.action, summary: r.summary, who: r.actor_name || "מנהל", at: r.created_date, undone: !!r.undone_at }));
}

export async function getSettingChange(service, area, id) {
  const [row] = rowsOf(await service.entities.SettingChange.filter({ id, area }, { limit: 1 }));
  if (!row) return null;
  let undo = null;
  try { undo = JSON.parse(row.undo_data); } catch { undo = null; }
  return { ...row, undo };
}

export const markSettingChangeUndone = (service, id) =>
  service.entities.SettingChange.update(id, { undone_at: new Date().toISOString() });
