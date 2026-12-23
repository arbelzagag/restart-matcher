// ── כלי פיתוח: בדיקה לפני מחיקה, ומחיקה. למנהל בלבד. ──
// בדיקה: קריאה בלבד. חוזרים לדפדפן רק סוג הרשומה, השם, תאריך היצירה, המקום בלוח הראשי,
// וכמה רשומות מצביעות עליה (עם המזהים שלהן). בלי תוכן.
// מחיקה: רק פניות ולקוחות, הכל או כלום. השרת בודק שוב רגע לפני, ואם יש ברשימה רשומה שמצביעים עליה — לא נמחק כלום.
// בכשל באמצע עוצרים ומחזירים בדיוק מה נמחק. לפני המחיקה חוזר גיבוי של הרשומות המלאות.
// המסד משותף לכל הבראנצ'ים: מחיקה כאן מוחקת לכולם.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MAX_IDS, deletePlan, runDeletes } from "@/lib/data-cleanup/references";
import { runCheck } from "@/lib/data-cleanup/check.server";

const IDS = z.array(z.string().regex(/^[0-9a-f]{24}$/)).min(1).max(MAX_IDS);
const forbidden = () => Object.assign(new Error("Forbidden"), { status: 403 });

export const checkBeforeDelete = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: IDS }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw forbidden();
    const { report, truncated } = await runCheck(context.getBase44().asServiceRole.entities, [...new Set(data.ids)]);
    return { readAt: new Date().toISOString(), truncated, ...report };
  });

// expected: כמה רשומות המשתמש אישר למחוק. אם בבדיקה החוזרת יוצא מספר אחר — לא מוחקים (משהו השתנה מאז).
export const deleteCheckedRecords = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: IDS, expected: z.number().int().min(1).max(MAX_IDS) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw forbidden();
    const E = context.getBase44().asServiceRole.entities;
    const { report, raw, truncated } = await runCheck(E, [...new Set(data.ids)]);
    const plan = deletePlan(report);
    const at = new Date().toISOString();
    if (truncated.length) return { at, status: "truncated", truncated, deleted: [] };
    if (!plan.ok) return { at, status: plan.blocked.length ? "blocked" : "nothing", blocked: plan.blocked, deleted: [] };
    if (plan.steps.length !== data.expected) return { at, status: "changed", expected: data.expected, now: plan.steps.length, deleted: [] };

    const backup = plan.steps.map((s) => raw.get(s.id));
    const result = await runDeletes(plan.steps, (entity, id) => E[entity].delete(id));
    return { at, status: result.failed ? "stopped" : "done", skipped: plan.skipped, backup, ...result };
  });
