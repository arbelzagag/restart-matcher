// תגיות הערכים של מרצה — עריכה למנהל (ניר) בלבד. המרצה עצמו רק צופה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";

export const MAX_LECTURER_VALUES = 3;

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

const items = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);

// כל הערכים לבחירה + הערכים הפעילים של המרצה.
export const adminLoadLecturerValues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const [values, links] = await Promise.all([
      service.entities.Value.filter({}, { sort: "value_name", limit: 500 }),
      service.entities.LecturerTopic.filter({ lecturer_id: data.lecturer_id, is_active: true }, { limit: 50 }),
    ]);
    return {
      values: items(values).map((v) => ({ id: v.id, name: v.value_name })),
      selected: items(links).map((l) => l.value_id),
    };
  });

// שמירת עד 3 ערכים: מכבה את מה שהוסר, מפעיל/יוצר את מה שנבחר.
export const adminSetLecturerValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    lecturer_id: z.string().min(1).max(64),
    value_ids: z.array(z.string().min(1).max(64)).max(MAX_LECTURER_VALUES),
  }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const actor = { userId: context.user.id, isAdmin: true };
    const links = items(await service.entities.LecturerTopic.filter({ lecturer_id: data.lecturer_id }, { limit: 200 }));
    const wanted = new Set(data.value_ids);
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
        : await save(undefined, { lecturer_id: data.lecturer_id, value_id: valueId, is_active: true });
      if (!res.ok) return res;
    }
    return { ok: true };
  });