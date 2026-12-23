// תיקון מרצה בהרצאה שעברה: ניר רושם מי באמת העביר את ההרצאה (למשל מחליף של הרגע האחרון שלא עודכן בזמן).
// רישום בלבד — השלב לא משתנה ולא נשלחות הודעות. ההרצאה נספרת מעכשיו למרצה הנכון (מונים, היסטוריה, ההרצאות שלו),
// הבקשה של המרצה הקודם נסגרת, וההודעה ״מחכה לך הרצאה חדשה״ שלו יורדת מהמסך. נרשמת הערה בהיסטוריית הטיפול.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { makeDb } from "@/lib/schema/db.server";
import { retireNotice } from "@/lib/schema/notify.server";

const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const todayIL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());

// מותר בהרצאה שהתקיימה, או בהרצאה מתוכננת שהמועד שלה כבר עבר. הרצאה עתידית — ״החלפת מרצה״ הרגילה.
export function correctionAllowed(opp) {
  if (!opp?.assigned_lecturer_id) return false;
  if (opp.operational_status === "completed") return true;
  const day = String(opp.confirmed_datetime || opp.requested_date || "").slice(0, 10);
  return opp.operational_status === "assigned" && !!day && day < todayIL();
}

export const adminCorrectLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    note: z.string().trim().max(500).optional(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return fail("אין לך הרשאה לתקן מרצה");
    const service = context.getBase44().asServiceRole;
    const E = service.entities;
    const opp = await E.Opportunity.get(data.id).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (!correctionAllowed(opp)) return fail("תיקון מרצה אפשרי רק בהרצאה שהתקיימה או שהמועד שלה עבר. בהרצאה עתידית — ״החלפת מרצה״");
    if (opp.assigned_lecturer_id === data.lecturerId) return fail("זה כבר המרצה הרשום בהרצאה");
    const [before, after] = await Promise.all([
      E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null),
      E.Lecturer.get(data.lecturerId).catch(() => null),
    ]);
    if (!after) return fail("המרצה לא נמצא");

    const actor = { userId: context.user.id, isAdmin: true, correction: true };
    // שכר המרצה ומצב התשלום נשארים כמו שהם (שייכים להרצאה); השמירה לא מאפסת אותם.
    const res = await saveRecord({
      service, entity: "Opportunity", id: opp.id, actor,
      data: { assigned_lecturer_id: data.lecturerId, lecturer_fee: opp.lecturer_fee ?? null },
    }).catch((e) => fail(e.message));
    if (!res.ok) return res;

    const warnings = [];
    const db = makeDb(service);
    const save = (args) => saveRecord({ service, mode: "app", actor: { ...actor, system: true }, ...args });
    await retireNotice({ db, save, lecturerId: opp.assigned_lecturer_id, opportunityId: opp.id, kind: "lecture_assigned" });

    const from = before?.full_name || "המרצה הקודם";
    const to = after.full_name || "המרצה";
    const summary = [
      `תיקון מרצה: ${to} במקום ${from}${data.note ? ` — ${data.note}` : ""}`,
      "לא נשלחה הודעה לאף אחד מהמרצים",
      opp.lecturer_payment_status === "paid" ? `שימו לב: התשלום למרצה כבר סומן כשולם (ל${from})` : "",
    ].filter(Boolean).join("\n");
    const logged = await saveRecord({
      service, entity: "CustomerActivity", actor: { userId: context.user.id, isAdmin: true },
      data: {
        opportunity_id: opp.id, activity_type: "internal_note", outcome: "no_change", summary,
        author_id: context.user.id, author_name: context.user.full_name || context.user.email || "",
      },
    }).catch(() => ({ ok: false }));
    if (!logged.ok) warnings.push("התיקון נשמר, אבל התיעוד בהיסטוריית הטיפול לא נשמר");
    return { ok: true, warnings };
  });
