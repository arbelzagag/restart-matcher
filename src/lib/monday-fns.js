// חיבור המערכת ל-Monday — למנהל בלבד.
// כל קריאה ל-Monday יוצאת משכבת השרת, שנבדקת מול רשימת הבורדים המורשית.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { syncLecturerPool } from "@/lib/monday/lecturer-sync.server";
import { syncSalesBoard } from "@/lib/monday/sales-sync.server";
import { listWebhooks, createWebhook, webhookKey } from "@/lib/monday/client.server";
import { LECTURERS_BOARD_URL, SALES_BOARD_ID, SALES_BOARD_URL } from "@/lib/monday/boards";

const adminOnly = (context) => {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
};

export const syncLecturersWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context);
    const result = await syncLecturerPool(context.getBase44().asServiceRole);
    return { ...result, boardUrl: LECTURERS_BOARD_URL };
  });

// האירועים בבורד «מכירת הרצאות» שמעדכנים את המערכת מיד.
export const SALES_WEBHOOK_EVENTS = ["create_item", "change_column_value", "change_name", "item_moved_to_any_group"];

// webhooks של הבורד, פעם אחת: אירוע שכבר מחובר לא נוצר שוב.
async function ensureSalesWebhooks(origin) {
  const existing = new Set((await listWebhooks(SALES_BOARD_ID)).map((w) => w.event));
  const missing = SALES_WEBHOOK_EVENTS.filter((event) => !existing.has(event));
  if (!missing.length) return { connected: true, added: 0 };
  const url = `${origin}/api/monday-webhook?key=${await webhookKey()}`;
  for (const event of missing) await createWebhook(SALES_BOARD_ID, url, event);
  return { connected: true, added: missing.length };
}

// סנכרון הפניות עם «מכירת הרצאות». preview — רק סופרים מה יקרה, בלי לכתוב (מוצג לאישור לפני ההרצה).
export const syncInquiriesWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    preview: z.boolean().optional(),
    origin: z.string().url().max(200).regex(/^https:\/\/[^/?#]+$/).optional(),
  }))
  .handler(async ({ data, context }) => {
    adminOnly(context);
    const service = context.getBase44().asServiceRole;
    const result = await syncSalesBoard(service, { dryRun: !!data.preview });
    // עדכונים מיידיים ממאנדי: מחוברים בסנכרון הראשון (לא בתצוגה מקדימה, ולא בלי כתובת האתר).
    let live = null;
    if (!data.preview && data.origin) live = await ensureSalesWebhooks(data.origin).catch((error) => ({ connected: false, message: error?.message }));
    return { ...result, live, boardUrl: SALES_BOARD_URL };
  });
