// מתי טיפלו לאחרונה בכל פנייה — קריאה בלבד, לאדמין בלבד. לסימון ״N ימים בלי טיפול״ בלוח.
// טיפול = שינוי שנרשם ביומן הפנייה, או תיעוד של קשר עם הלקוח. שליחת בקשות למרצים מתווספת בלוח עצמו.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { nowIL } from "@/lib/il-time";
import { toDate } from "@/lib/treatment-history";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const CHUNK = 20;
const LIMIT = 1000;

// { [מזהה פנייה]: "YYYY-MM-DD" } בשעון ישראל.
export const adminLastTouches = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().min(1).max(64)).max(500) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const chunks = [];
    for (let i = 0; i < data.ids.length; i += CHUNK) chunks.push(data.ids.slice(i, i + CHUNK));
    const out = {};
    const add = (id, day) => { if (id && day && (!out[id] || day > out[id])) out[id] = day; };
    await Promise.all(chunks.flatMap((ids) => [
      // היומן כבר בשעון ישראל; מועד היצירה של תיעוד נשמר ב-UTC.
      E.InquiryLog.filter({ opportunity_id: { $in: ids } }, { sort: "-event_at", limit: LIMIT })
        .then((r) => rowsOf(r).forEach((l) => add(l.opportunity_id, String(l.event_at || "").slice(0, 10)))),
      E.CustomerActivity.filter({ opportunity_id: { $in: ids } }, { sort: "-created_date", limit: LIMIT })
        .then((r) => rowsOf(r).forEach((a) => a.created_date && add(a.opportunity_id, nowIL(toDate(a.created_date)).slice(0, 10)))),
    ]));
    return out;
  });
