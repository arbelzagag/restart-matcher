// הודעה בתוך המערכת למרצה שנבחר: מחכה לו הרצאה חדשה.
// מרצה ששובץ, השיבוץ שלו בוטל ושובץ שוב — מקבל את ההודעה מחדש.
import { isEmpty } from "@/lib/schema/fields";
import { findNotice, noticeTime, notifyLecturer, retireClosureNotices } from "@/lib/schema/notify.server";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

export async function sendAssignedNotice({ record, changed, db, save }) {
  if (!changed("assigned_lecturer_id") || isEmpty(record.assigned_lecturer_id)) return;
  const lecturerId = record.assigned_lecturer_id;
  const released = await findNotice(db, lecturerId, record.id, "assignment_released");
  const account = await db.get("Account", record.account_id);
  const org = account?.account_name || "";
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const what = `הרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
  // שובץ אחרי שנאמר לו ״הפעם זה לא הסתדר״ / ״השיבוץ בוטל״ / ״ההרצאה בוטלה״: ההודעות ההן כבר לא נכונות ויורדות מהמסך.
  await retireClosureNotices({ db, save, lecturerId, opportunityId: record.id });
  return notifyLecturer({
    db, save, lecturerId, opportunityId: record.id, kind: "lecture_assigned",
    title: "מחכה לך הרצאה חדשה",
    message: `שובצת ל${what}, כל הפרטים מופיעים בלוח ההרצאות שלך`,
    since: noticeTime(released),
  });
}

// הרצאה שבוטלה ונפתחה מחדש: המרצה המשובץ מקבל הודעה שהיא חזרה (״ההרצאה בוטלה״ יורדת מהמסך).
export async function sendReopenedNotice({ record, db, save }) {
  const lecturerId = record.assigned_lecturer_id;
  if (isEmpty(lecturerId)) return;
  const account = await db.get("Account", record.account_id);
  const org = account?.account_name || "";
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  await retireClosureNotices({ db, save, lecturerId, opportunityId: record.id });
  return notifyLecturer({
    db, save, lecturerId, opportunityId: record.id, kind: "lecture_assigned",
    title: "ההרצאה חזרה ללוח",
    message: `ההרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""} מתקיימת כמתוכנן. כל הפרטים בלוח ההרצאות שלך`,
    since: Date.now(),
  });
}

// שינוי מועד או מקום של הרצאה שכבר שובצה: המרצה המשובץ מקבל הודעה עם הפרטים החדשים.
// משתמשים בהודעת השיבוץ הקיימת של המרצה (אותו סוג), שמתחדשת ומוצגת שוב כלא נקראה.
const SCHEDULE_FIELDS = ["requested_date", "requested_time", "confirmed_datetime", "requested_location", "confirmed_location", "lecture_format"];
const fmtTime = (d) => (d && d.length > 15 ? d.slice(11, 16) : "");

export async function sendScheduleNotice({ record, changed, db, save }) {
  if (isEmpty(record.assigned_lecturer_id) || changed("assigned_lecturer_id") || record.operational_status !== "assigned") return;
  if (!SCHEDULE_FIELDS.some((f) => changed(f))) return;
  const account = await db.get("Account", record.account_id);
  const org = account?.account_name || "";
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const time = fmtTime(record.confirmed_datetime) || record.requested_time || "";
  const when = date ? ` ${date}${time ? ` בשעה ${time}` : ""}` : "";
  return notifyLecturer({
    db, save, lecturerId: record.assigned_lecturer_id, opportunityId: record.id, kind: "lecture_assigned",
    title: "עודכנו פרטי ההרצאה",
    message: `פרטי ההרצאה${org ? ` ב${org}` : ""} עודכנו.${when ? ` המועד:${when}.` : ""} כל הפרטים בלוח ההרצאות שלך`,
    since: Date.now(),
  });
}

// מועד ההרצאה השתנה אחרי השיבוץ: המרצה המשובץ מתבקש לאשר את המועד החדש (בקשת הזמינות שלו חוזרת ל״ממתינה״).
// אם לא יאשר — השיבוץ מסומן בסיכון והחלטה על החלפה אצל ניר. המרצה נשאר משובץ עד אז.
export async function reconfirmAssignedDate({ record, changed, db, save, actor }) {
  if (isEmpty(record.assigned_lecturer_id) || changed("assigned_lecturer_id") || record.operational_status !== "assigned") return;
  if (!["requested_date", "requested_time", "confirmed_datetime"].some((f) => changed(f))) return;
  if (actor?.correction) return;
  const date = (record.confirmed_datetime || "").slice(0, 10) || record.requested_date || "";
  const time = fmtTime(record.confirmed_datetime) || record.requested_time || "";
  if (!date || !time) return;
  // גם בקשה שעוד ממתינה לאישור מועד קודם (שינוי שני) או שהמרצה כבר סירב לה — נשאלת על המועד האחרון.
  const when = `${date}T${time.slice(0, 5)}:00`;
  const checks = (await db.find("AvailabilityCheck", { opportunity_id: record.id, lecturer_id: record.assigned_lecturer_id, availability_request_status: { $in: ["available", "pending", "unavailable"] } }, 5))
    .filter((c) => String(c.proposed_datetime || "").slice(0, 16) !== when.slice(0, 16));
  for (const c of checks) {
    const waiting = c.availability_request_status === "pending";
    await save({ entity: "AvailabilityCheck", id: c.id, data: {
      availability_request_status: "pending", previous_answer: waiting ? (c.previous_answer || "available") : c.availability_request_status,
      // המועד שאליו ניתנה התשובה הקודמת — בלעדיו המרצה רואה ״ההרצאה חזרה לחיפוש מרצה״ במקום ״המועד עודכן״.
      previous_proposed_datetime: (waiting && c.previous_proposed_datetime) || c.proposed_datetime || null,
      proposed_datetime: when, alt_datetime: null, response_note: null, responded_at: null,
      sent_at: new Date().toISOString(),
    } }).catch(() => null);
  }
}
