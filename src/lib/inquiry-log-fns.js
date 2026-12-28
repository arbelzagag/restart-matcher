// יומן הפעילות של פנייה: רשומות InquiryLog (מהיום והלאה) + אירועים שכבר שמורים בנתונים
// (קבלת הפנייה לפניות ישנות, בקשות זמינות ותשובות מרצים). מהחדש לישן, שעון ישראל.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { nowIL } from "@/lib/il-time";
import { toDate } from "@/lib/treatment-history";
import { returnedMap } from "@/lib/returned.server";
import { isSystemNote } from "@/lib/system-notes";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const SOURCE = { website: "מטופס האתר", phone: "טלפונית" };
// UTC (עם או בלי Z) ← שעון ישראל בלי אזור זמן, כמו event_at ביומן.
const il = (s) => (s ? nowIL(toDate(s)) : "");

// מתי הפנייה הוחזרה לטיפול אחרי שנסגרה (לתג ״הוחזרה״ בראש הפנייה). ריק = לא הוחזרה.
export const adminReturnedAt = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    return { at: (await returnedMap(E, [data.opportunityId])).get(data.opportunityId) || "" };
  });

export const adminInquiryLog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const id = data.opportunityId;
    const [opp, logs, checks, acts] = await Promise.all([
      E.Opportunity.get(id),
      E.InquiryLog.filter({ opportunity_id: id }, { sort: "-event_at", limit: 300 }).then(rowsOf).catch(() => []),
      E.AvailabilityCheck.filter({ opportunity_id: id, delivery_status: { $ne: "draft" } }, { limit: 200 }).then(rowsOf),
      E.CustomerActivity.filter({ opportunity_id: id, activity_type: "internal_note" }, { limit: 200 }).then(rowsOf).catch(() => []),
    ]);
    const lecturerIds = [...new Set(checks.map((c) => c.lecturer_id).filter(Boolean))];
    const lecturers = lecturerIds.length ? rowsOf(await E.Lecturer.filter({ id: { $in: lecturerIds } }, { limit: 200 })) : [];
    const nameOf = (lid) => lecturers.find((l) => l.id === lid)?.full_name || "מרצה";

    const events = logs.map((l) => ({ key: l.id, at: l.event_at, kind: l.kind, text: l.text, who: l.actor_name || (l.actor_id ? "" : l.kind === "created" && opp.inquiry_source === "website" ? "הלקוח" : "המערכת") }));
    const created = logs.find((l) => l.kind === "created");
    if (!created && opp.created_date) {
      events.push({ key: "created", at: il(opp.created_date), kind: "created", text: `הפנייה נפתחה ${SOURCE[opp.inquiry_source] || ""}`.trim(), who: "" });
    }
    for (const c of checks) {
      if (c.sent_at) events.push({ key: `sent:${c.id}`, at: il(c.sent_at), kind: "request", text: `נשלחה בקשת זמינות ל${nameOf(c.lecturer_id)}`, who: "" });
      const answer = { available: "זמינות אושרה", unavailable: "אין זמינות" }[c.availability_request_status];
      if (answer && c.responded_at) events.push({ key: `ans:${c.id}`, at: il(c.responded_at), kind: "answer", text: `תשובת ${nameOf(c.lecturer_id)}: ${answer}`, who: nameOf(c.lecturer_id) });
    }
    // הודעות מערכת ישנות שנשמרו כ״הערה פנימית״ — מוצגות כאן במקום בהיסטוריית הטיפול.
    for (const a of acts.filter(isSystemNote)) events.push({ key: `act:${a.id}`, at: il(a.created_date), kind: "stage", text: a.summary, who: a.author_name || "" });
    events.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    // מי פתח: רק כשהפתיחה נרשמה ביומן (פניות חדשות). טופס האתר — הלקוח.
    const createdBy = created
      ? { name: created.actor_name || (opp.inquiry_source === "website" ? "הלקוח, בטופס האתר" : ""), at: created.event_at }
      : { name: "", at: il(opp.created_date) };
    return { events, createdBy };
  });
