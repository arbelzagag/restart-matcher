// הודעות "הזימון נסגר" — הודעה אישית לכל מרצה שקיבל זימון, כשנבחר מרצה אחר או כשההרצאה בוטלה.
// הודעה אחת לכל מרצה + הזדמנות + סוג (מתחדשת רק אחרי בקשה חדשה), ואינה מזכירה מרצים אחרים.
import { isEmpty } from "@/lib/schema/fields";
import { FROZEN_MARK } from "@/lib/schema/pipeline-sync.server";
import { findNotice, noticeTime, notifyLecturer, retireNotice, toMs } from "@/lib/schema/notify.server";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

function textFor(kind, org, date) {
  const what = `ההרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
  if (kind === "lecture_cancelled") {
    return {
      title: "ההרצאה בוטלה",
      message: `רצינו לעדכן ש${what} בוטלה, ולכן בקשת הזמינות נסגרה, תודה על הזמן שהקדשת, נשמח לפנות אליך שוב בהזדמנויות הבאות`,
    };
  }
  return {
    title: "הפעם זה לא הסתדר",
    message: "תודה על הזמינות. הפעם זה לא הסתדר, נשמח לחזור אליך בהזדמנות הבאה.",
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

// ״הפעם זה לא הסתדר״ נשלח שוב רק למי שקיבל בקשה חדשה אחרי ההודעה הקודמת שלו.
// מי שהשיבוץ שלו בוטל כבר קיבל הודעה משלו — לא מקבל עליה עוד הודעה.
export async function sendClosureNotices({ record, kind, db, save }) {
  const checks = await db.find("AvailabilityCheck", { opportunity_id: record.id, delivery_status: { $ne: "draft" } }, 500);
  const skip = kind === "lecturer_selected" ? record.assigned_lecturer_id : null;
  // ביטול: רק מי שהבקשה שלו נסגרה עכשיו עם הפנייה (הוקפאה), והמרצה המשובץ.
  // מי שהבקשה שלו נסגרה קודם (הוחלף, לא נבחר, הבקשה בוטלה) כבר יצא מההרצאה ולא מקבל הודעת ביטול.
  const involved = kind === "lecture_cancelled"
    ? checks.filter((c) => c.lecturer_id === record.assigned_lecturer_id || c.availability_request_status !== "cancelled" || (c.response_note || "").includes(FROZEN_MARK))
    : checks;
  const lecturerIds = [...new Set(involved.map((c) => c.lecturer_id))].filter((id) => id && id !== skip);
  if (!lecturerIds.length) return;

  const account = await db.get("Account", record.account_id);
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const text = textFor(kind, account?.account_name || "", date);

  for (const lecturerId of lecturerIds) {
    // כל ביטול הוא אירוע חדש: גם אחרי פתיחה מחדש וביטול נוסף ההודעה נשלחת שוב.
    let since = kind === "lecture_cancelled" ? Date.now() : 0;
    if (kind === "lecturer_selected") {
      since = Math.max(...checks.filter((c) => c.lecturer_id === lecturerId).map((c) => toMs(c.sent_at)));
      const [selected, released] = await Promise.all([
        findNotice(db, lecturerId, record.id, "lecturer_selected"),
        findNotice(db, lecturerId, record.id, "assignment_released"),
      ]);
      if ((selected || released) && Math.max(noticeTime(selected), noticeTime(released)) >= since) continue;
    }
    // ההרצאה בוטלה: ״מחכה לך הרצאה חדשה״ של המרצה המשובץ כבר לא נכונה — יורדת מהמסך לפני הודעת הביטול.
    if (kind === "lecture_cancelled") await retireNotice({ db, save, lecturerId, opportunityId: record.id, kind: "lecture_assigned" });
    const res = await notifyLecturer({ db, save, lecturerId, opportunityId: record.id, kind, ...text, since });
    if (res && !res.ok) return { ok: false, errors: { _form: "חלק מההודעות למרצים לא נשלחו" } };
  }
}
