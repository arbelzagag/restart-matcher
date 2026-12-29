// מונה ״שיבוצים״ בראש הלוח — קריאה בלבד מיומן הפנייה, לאדמין בלבד.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { nowIL } from "@/lib/il-time";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const LIMIT = 1000;

// מזהי הפניות ששובץ להן מרצה מתחילת החודש (שעון ישראל). הנוסח נכתב ב-schema/inquiry-log.server.js;
// ״(במקום …)״ הוא החלפת מרצה — לא שיבוץ חדש.
export const adminMonthAssignments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const from = `${nowIL().slice(0, 7)}-01T00:00:00`;
    const rows = rowsOf(await E.InquiryLog.filter({ kind: "field", event_at: { $gte: from }, text: { $regex: "^שיבוץ: " } }, { sort: "-event_at", limit: LIMIT }));
    return [...new Set(rows.filter((r) => !String(r.text).includes("(במקום ")).map((r) => r.opportunity_id))];
  });
