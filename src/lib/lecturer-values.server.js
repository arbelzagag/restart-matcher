import { saveRecord } from "@/lib/schema/writer.server";

const items = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);

// מחיל סט ערכים על מרצה: מכבה את מה שהוסר, מפעיל/יוצר את מה שנבחר. משותף לעריכת המנהל ולעריכת המרצה עצמו.
export async function applyLecturerValues({ service, lecturerId, valueIds, actor }) {
  const links = items(await service.entities.LecturerTopic.filter({ lecturer_id: lecturerId }, { limit: 200 }));
  const wanted = new Set(valueIds);
  const save = (id, patch) => saveRecord({ service, entity: "LecturerTopic", id, data: patch, actor });

  for (const l of links) {
    if (l.is_active && !wanted.has(l.value_id)) {
      const res = await save(l.id, { is_active: false });
      if (!res.ok) return res;
    }
  }
  for (const valueId of wanted) {
    const link = links.find((l) => l.value_id === valueId);
    if (link?.is_active) continue;
    const res = link
      ? await save(link.id, { is_active: true })
      : await save(undefined, { lecturer_id: lecturerId, value_id: valueId, is_active: true });
    if (!res.ok) return res;
  }
  return { ok: true };
}
