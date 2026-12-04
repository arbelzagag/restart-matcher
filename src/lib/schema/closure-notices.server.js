// הודעות "הזימון נסגר" — הודעה אישית לכל מרצה שקיבל זימון, כשנבחר מרצה אחר או כשההרצאה בוטלה.
// כל הודעה נכתבת רק פעם אחת לכל מרצה + הזדמנות + סוג, ואינה מזכירה מרצים אחרים.
import { isEmpty } from "@/lib/schema/fields";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "");

function textFor(kind, org, date) {
  const what = `ההרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
  if (kind === "lecture_cancelled") {
    return {
      title: "ההרצאה בוטלה",
      message: `רצינו לעדכן ש${what} בוטלה, ולכן הזימון כבר אינו רלוונטי. תודה רבה על הזמן שהקדשת — נשמח לפנות אליך שוב בהזדמנויות הבאות.`,
    };
  }
  return {
    title: "הזימון כבר אינו רלוונטי",
    message: `תודה שבדקת את זמינותך ל${what}. השיבוץ להרצאה הזו נסגר, ולכן הזימון כבר אינו רלוונטי עבורך. נשמח לפנות אליך שוב בהזדמנויות הבאות.`,
  };
}

// מחזיר את סוג הסגירה שקרה בשמירה הזו, או null.
export function closureKind({ record, changed }) {
  const cancelled =
    (changed("operational_status") && record.operational_status === "cancelled") ||
    (changed("sales_status") && record.sales_status === "did_not_happen");
  if (cancelled) return "lecture_cancelled";
  if (changed("assigned_lecturer_id") && !isEmpty(record.assigned_lecturer_id)) return "lecturer_selected";
  return null;
}

export async function sendClosureNotices({ record, kind, db, save }) {
  const checks = await db.find("AvailabilityCheck", { opportunity_id: record.id, delivery_status: { $ne: "draft" } }, 500);
  const skip = kind === "lecturer_selected" ? record.assigned_lecturer_id : null;
  const lecturerIds = [...new Set(checks.map((c) => c.lecturer_id))].filter((id) => id && id !== skip);
  if (!lecturerIds.length) return;

  const account = await db.get("Account", record.account_id);
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const text = textFor(kind, account?.account_name || "", date);

  for (const lecturerId of lecturerIds) {
    const sent = await db.find("LecturerNotification", { lecturer_id: lecturerId, opportunity_id: record.id, kind }, 1);
    if (sent.length) continue;
    const res = await save({ entity: "LecturerNotification", data: { lecturer_id: lecturerId, opportunity_id: record.id, kind, ...text } });
    if (!res.ok) return { ok: false, errors: { _form: "חלק מההודעות למרצים לא נשלחו" } };
  }
}