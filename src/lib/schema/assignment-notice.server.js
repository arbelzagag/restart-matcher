// הודעה בתוך המערכת למרצה שנבחר: מחכה לו הרצאה חדשה. נכתבת פעם אחת לכל מרצה + הזדמנות בכל ״סבב״
// (הרצאה ששוחזרה מהארכיון ושובצה שוב — סבב חדש, וההודעה נכתבת שוב. ראו closure-notices.server.js).
import { isEmpty } from "@/lib/schema/fields";
import { hasNoticeSince, roundStartOf } from "@/lib/schema/closure-notices.server";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

export async function sendAssignedNotice({ record, changed, db, save }) {
  if (!changed("assigned_lecturer_id") || isEmpty(record.assigned_lecturer_id)) return;
  const lecturerId = record.assigned_lecturer_id;
  const since = await roundStartOf(db, record.id);
  if (await hasNoticeSince(db, { lecturerId, opportunityId: record.id, kind: "lecture_assigned", since })) return;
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
      message: `שובצת ל${what}, כל הפרטים מופיעים בלוח ההרצאות שלך`,
    },
  });
}