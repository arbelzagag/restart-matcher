// חיבור המערכת ל-Monday — למנהל בלבד.
// כל קריאה ל-Monday יוצאת משכבת השרת, שנבדקת מול רשימת הבורדים המורשית.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { syncLecturerPool } from "@/lib/monday/lecturer-sync.server";
import { syncSalesBoard } from "@/lib/monday/sales-sync.server";
import { listWebhooks, createWebhook, deleteWebhook, webhookKey } from "@/lib/monday/client.server";
import { liveSync } from "@/lib/monday/live";
import { LECTURERS_BOARD_ID, LECTURERS_BOARD_URL, SALES_BOARD_ID, SALES_BOARD_URL } from "@/lib/monday/boards";

const adminOnly = (context) => {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
};

// האירועים בכל בורד שמעדכנים את המערכת מיד.
export const SALES_WEBHOOK_EVENTS = ["create_item", "change_column_value", "change_name", "item_moved_to_any_group"];
export const LECTURER_WEBHOOK_EVENTS = ["create_item", "change_column_value", "change_name"];
const originSchema = z.string().url().max(200).regex(/^https:\/\/[^/?#]+$/).optional();

// webhooks של הבורד, פעם אחת: אירוע שכבר מחובר לא נוצר שוב.
// כל כפתור מחבר רק את הבורד שלו — כך הפניות מהבורד נכנסות רק אחרי שהסנכרון הראשון שלהן אושר בתצוגה המקדימה.
const BOARD_EVENTS = { [SALES_BOARD_ID]: SALES_WEBHOOK_EVENTS, [LECTURERS_BOARD_ID]: LECTURER_WEBHOOK_EVENTS };
async function ensureMondayWebhooks(origin, board) {
  const url = `${origin}/api/monday-webhook?key=${await webhookKey()}`;
  const existing = new Set((await listWebhooks(board)).map((w) => w.event));
  const missing = BOARD_EVENTS[board].filter((e) => !existing.has(e));
  for (const event of missing) await createWebhook(board, url, event);
  return { connected: true, added: missing.length };
}
// כשהעדכונים הנכנסים כבויים — ה-webhooks שכבר נוצרו בבורד נמחקים דרך ה-API (גם מי שאינו מנהל בבורד במאנדי לא יכול למחוק אותם ידנית).
async function removeMondayWebhooks(board) {
  const hooks = await listWebhooks(board);
  for (const hook of hooks) await deleteWebhook(hook.id);
  return { connected: false, removed: hooks.length };
}
const connectLive = (origin, board) => {
  if (!liveSync.inbound) return removeMondayWebhooks(board).catch((error) => ({ connected: false, message: error?.message }));
  return origin ? ensureMondayWebhooks(origin, board).catch((error) => ({ connected: false, message: error?.message })) : null;
};

export const syncLecturersWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ origin: originSchema }).optional())
  .handler(async ({ data, context }) => {
    adminOnly(context);
    const result = await syncLecturerPool(context.getBase44().asServiceRole);
    return { ...result, live: await connectLive(data?.origin, LECTURERS_BOARD_ID), boardUrl: LECTURERS_BOARD_URL };
  });

// סנכרון הפניות עם «מכירת הרצאות». preview — רק סופרים מה יקרה, בלי לכתוב (מוצג לאישור לפני ההרצה).
export const syncInquiriesWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    preview: z.boolean().optional(),
    origin: originSchema,
  }))
  .handler(async ({ data, context }) => {
    adminOnly(context);
    const service = context.getBase44().asServiceRole;
    const result = await syncSalesBoard(service, { dryRun: !!data.preview, notify: true });
    // עדכונים מיידיים ממאנדי: מחוברים בסנכרון הראשון (לא בתצוגה מקדימה, ולא בלי כתובת האתר).
    const live = data.preview && liveSync.inbound ? null : await connectLive(data.origin, SALES_BOARD_ID);
    return { ...result, live, boardUrl: SALES_BOARD_URL };
  });

// בדיקה תקופתית (כל דקה, כשהלוח פתוח): מה השתנה במאנדי מאז — משיכה בלבד, בהרשאות השרת.
// במקום webhooks: בקשה אחת קבועה לדקה, בלי «גלים» של הודעות. פריטים שלא השתנו לא עולים אף קריאה ל-Base44.
// משובי לקוחות שלא הגיעו לבורד המשובים במאנדי — ניסיון חוזר אוטומטי (בלי כפילויות), מהלוח, כל 10 דקות.
export const retryFeedbackToMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context);
    const { retryRecentFeedback } = await import("@/lib/monday/feedback-sync.server");
    return retryRecentFeedback(context.getBase44().asServiceRole);
  });

// כפילויות בבורד המשובים: רשימה לאישור, ואז מחיקה של השורות שסומנו בלבד.
export const findFeedbackDuplicatesFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context);
    const { findFeedbackDuplicates } = await import("@/lib/monday/feedback-sync.server");
    return { groups: await findFeedbackDuplicates() };
  });

export const deleteFeedbackDuplicatesFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ itemIds: z.array(z.string().regex(/^\d+$/)).min(1).max(100) }))
  .handler(async ({ data, context }) => {
    adminOnly(context);
    const { deleteFeedbackDuplicates } = await import("@/lib/monday/feedback-sync.server");
    return deleteFeedbackDuplicates(data.itemIds);
  });

export const pollMondayChanges = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ inquiries: z.boolean(), lecturers: z.boolean() }))
  .handler(async ({ data, context }) => {
    adminOnly(context);
    const service = context.getBase44().asServiceRole;
    const inquiries = data.inquiries ? await syncSalesBoard(service, { pushUnlinked: false, notify: true }) : null;
    const lecturers = data.lecturers ? await syncLecturerPool(service, { pushUnlinked: false }) : null;
    return { inquiries, lecturers };
  });
