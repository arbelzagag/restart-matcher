// שמירה, מחיקה וייבוא של ישויות הסכמה — למנהל בלבד, תמיד דרך שכבת האכיפה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { ENTITY_NAMES } from "@/lib/schema/specs";
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { importDataset } from "@/lib/import/dataset.server";
import { adminCan, adminBlocked, adminSaveBlock, adminImportBlock, BLOCKED_MESSAGES } from "@/lib/admin-policy";

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

const Entity = z.enum(ENTITY_NAMES);
const Data = z.record(z.string(), z.any());

// יצירה / עדכון רגילים: כל הכללים (שלמות + תהליך). אין פרמטר לעקיפה.
// מה שחסום לאדמין בפעולות כאן מוגדר ב־admin-policy.
export const adminSaveRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: Entity, id: z.string().min(1).max(64).optional(), data: Data }))
  .handler(({ data, context }) => {
    const service = requireAdmin(context);
    const blocked = adminSaveBlock(data.entity, data.id, data.data);
    if (blocked) return adminBlocked(blocked);
    return saveRecord({
      service,
      entity: data.entity,
      id: data.id,
      data: data.data,
      mode: "app",
      actor: { userId: context.user.id, isAdmin: true },
    });
  });

// מחיקה: מדורגת לילדים המוגדרים, חסומה כשרשומה אחרת מצביעה עליה.
export const adminDeleteRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: Entity, id: z.string().min(1).max(64) }))
  .handler(({ data, context }) => {
    const service = requireAdmin(context);
    if (!adminCan("deleteRecords")) return adminBlocked(BLOCKED_MESSAGES.deleteRecords);
    return deleteRecord({ service, entity: data.entity, id: data.id });
  });

// ייבוא: כללי שלמות בלבד, בלי כללי תהליך ובלי השלמות אוטומטיות.
// מצב dataset (חד־פעמי, בלי ממשק): 10 קובצי הדמו לפי file_uri פרטי לכל ישות.
export const adminImportRecords = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.union([
      z.object({ entity: Entity, records: z.array(Data).min(1).max(500) }),
      z.object({ dataset: z.record(Entity, z.string().min(1).max(500)) }),
    ])
  )
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    if (!adminCan("importRecords")) return adminBlocked(BLOCKED_MESSAGES.importRecords);
    if (data.dataset) {
      const files = {};
      for (const [entity, source] of Object.entries(data.dataset)) {
        const url = source.startsWith("https://media.base44.com/")
          ? source
          : (await service.integrations.Core.CreateFileSignedUrl({ file_uri: source })).signed_url;
        files[entity] = await (await fetch(url)).text();
      }
      return importDataset({ service, files });
    }
    const results = [];
    for (const [index, row] of data.records.entries()) {
      const blocked = adminImportBlock(data.entity, row);
      const res = blocked ? adminBlocked(blocked) : await saveRecord({ service, entity: data.entity, data: row, mode: "import" });
      results.push(res.ok ? { index, ok: true, id: res.record.id } : { index, ok: false, errors: res.errors });
    }
    return { imported: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results };
  });