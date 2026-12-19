// שמירה, מחיקה וייבוא של ישויות הסכמה — למנהל בלבד, תמיד דרך שכבת האכיפה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { ENTITY_NAMES } from "@/lib/schema/specs";
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { importDataset } from "@/lib/import/dataset.server";

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

const Entity = z.enum(ENTITY_NAMES);
const Data = z.record(z.string(), z.any());

// יצירה / עדכון רגילים: כל הכללים (שלמות + תהליך). אין פרמטר לעקיפה.
export const adminSaveRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: Entity, id: z.string().min(1).max(64).optional(), data: Data }))
  .handler(({ data, context }) =>
    saveRecord({
      service: requireAdmin(context),
      entity: data.entity,
      id: data.id,
      data: data.data,
      mode: "app",
      actor: { userId: context.user.id, isAdmin: true },
    })
  );

// מחיקה: מדורגת לילדים המוגדרים, חסומה כשרשומה אחרת מצביעה עליה.
export const adminDeleteRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: Entity, id: z.string().min(1).max(64) }))
  .handler(({ data, context }) => deleteRecord({ service: requireAdmin(context), entity: data.entity, id: data.id, actor: { userId: context.user.id, isAdmin: true } }));

// בקשת עדכון פרטי בנק — האדמין מציע, המרצה מאשר. לא נשמר ישירות על רשומת המרצה.
export const adminRequestBankUpdate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      lecturer_id: z.string().min(1).max(64),
      account_holder: z.string().trim().max(120),
      bank_name: z.string().trim().max(60),
      bank_branch: z.string().trim().max(20),
      bank_branch_name: z.string().trim().max(160),
      bank_account_number: z.string().trim().max(30),
      invoice_type: z.string().trim().max(30),
      invoice_name: z.string().trim().max(120),
      business_id: z.string().trim().max(20),
    })
  )
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    // סגירת בקשות קודמות שעדיין ממתינות — רק בקשה אחת פתוחה בכל רגע.
    await service.entities.BankUpdateRequest.updateMany(
      { lecturer_id: data.lecturer_id, request_status: "pending" },
      { $set: { request_status: "rejected", decided_at: new Date().toISOString() } }
    ).catch(() => {});
    return saveRecord({
      service,
      entity: "BankUpdateRequest",
      data: {
        lecturer_id: data.lecturer_id,
        account_holder: data.account_holder,
        bank_name: data.bank_name,
        bank_branch: data.bank_branch,
        bank_branch_name: data.bank_branch_name,
        bank_account_number: data.bank_account_number,
        invoice_type: data.invoice_type,
        invoice_name: data.invoice_name,
        business_id: data.business_id,
        requested_by_id: context.user.id,
      },
      mode: "app",
      actor: { userId: context.user.id, isAdmin: true },
    });
  });

// בקשות עדכון בנק למרצה — לאדמין בלבד, האחרונות לפי תאריך.
export const adminLoadBankRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const rows = await service.entities.BankUpdateRequest.filter(
      { lecturer_id: data.lecturer_id },
      { sort: "-created_date", limit: 10 }
    );
    return Array.isArray(rows) ? rows : rows?.items || [];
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
      const res = await saveRecord({ service, entity: data.entity, data: row, mode: "import" });
      results.push(res.ok ? { index, ok: true, id: res.record.id } : { index, ok: false, errors: res.errors });
    }
    return { imported: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results };
  });