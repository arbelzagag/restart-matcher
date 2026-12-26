// הודעה בתוך המערכת למרצה שנבחר: מחכה לו הרצאה חדשה.
// מרצה ששובץ, השיבוץ שלו בוטל ושובץ שוב — מקבל את ההודעה מחדש.
import { isEmpty } from "@/lib/schema/fields";
import { findNotice, noticeTime, notifyLecturer } from "@/lib/schema/notify.server";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

export async function sendAssignedNotice({ record, changed, db, save }) {
  if (!changed("assigned_lecturer_id") || isEmpty(record.assigned_lecturer_id)) return;
  const lecturerId = record.assigned_lecturer_id;
  const released = await findNotice(db, lecturerId, record.id, "assignment_released");
  const account = await db.get("Account", record.account_id);
  const org = account?.account_name || "";
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const what = `הרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
  return notifyLecturer({
    db, save, lecturerId, opportunityId: record.id, kind: "lecture_assigned",
    title: "מחכה לך הרצאה חדשה",
    message: `שובצת ל${what}, כל הפרטים מופיעים בלוח ההרצאות שלך`,
    since: noticeTime(released),
  });
}
