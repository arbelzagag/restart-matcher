// הודעה בתוך המערכת למרצה שנבחר: מחכה לו הרצאה חדשה. נכתבת פעם אחת לכל מרצה + הזדמנות.
import { isEmpty } from "@/lib/schema/fields";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "");

export async function sendAssignedNotice({ record, changed, db, save }) {
  if (!changed("assigned_lecturer_id") || isEmpty(record.assigned_lecturer_id)) return;
  const lecturerId = record.assigned_lecturer_id;
  const sent = await db.find("LecturerNotification", { lecturer_id: lecturerId, opportunity_id: record.id, kind: "lecture_assigned" }, 1);
  if (sent.length) return;
  const account = await db.get("Account", record.account_id);
  const org = account?.account_name || "";
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const what = `הרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
  return save({
    entity: "LecturerNotification",
    data: {
      lecturer_id: lecturerId,
      opportunity_id: record.id,
      kind: "lecture_assigned",
      title: "מחכה לך הרצאה חדשה",
      message: `שובצת ל${what}. כל הפרטים מופיעים בלוח ההרצאות שלך.`,
    },
  });
}