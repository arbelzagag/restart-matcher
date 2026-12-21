// הודעות "הזימון נסגר" — הודעה אישית לכל מרצה שקיבל זימון, כשנבחר מרצה אחר או כשההרצאה בוטלה.
// כל הודעה נכתבת רק פעם אחת לכל מרצה + הזדמנות + סוג בתוך אותו ״סבב״, ואינה מזכירה מרצים אחרים.
//
// סבב: הרצאה שבוטלה ושוחזרה מהארכיון (lecture-restore.server.js) חוזרת ל״בירור וסגירת פרטים״, והמרצים
// מוזמנים מחדש — סבב חדש. תחילת הסבב הנוכחי = הודעת הביטול האחרונה של ההזדמנות (אם הייתה); לפני כל ביטול
// יש סבב אחד בלבד, ולכן בלי שחזור ההתנהגות זהה לזו שהייתה תמיד. בזכות זה:
// · הרצה חוזרת של אותה שמירה לא משכפלת הודעות.
// · אחרי שחזור, מרצה ששובץ שוב מקבל שוב ״שובצת״, וביטול נוסף מגיע שוב למי שהוזמן בסבב החדש.
// · מרצה שהוזמן רק בסבב קודם (וכבר קיבל עליו הודעת סגירה) לא מקבל הודעות על הסבב החדש.
import { isEmpty } from "@/lib/schema/fields";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

// זמן במילישניות. חותמות הזמן של Base44 (created_date) מגיעות לפעמים בלי אזור זמן — הן ב-UTC.
const ms = (value) => {
  if (!value) return 0;
  const s = String(value);
  const t = Date.parse(/(z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
  return Number.isNaN(t) ? 0 : t;
};

// תחילת הסבב הנוכחי של ההזדמנות (0 = לא היה ביטול — סבב ראשון).
export async function roundStartOf(db, opportunityId) {
  const cancels = await db.find("LecturerNotification", { opportunity_id: opportunityId, kind: "lecture_cancelled" }, 500);
  return Math.max(0, ...cancels.map((n) => ms(n.created_date)));
}

// האם המרצה כבר קיבל בסבב הנוכחי הודעה מהסוג הזה על ההזדמנות.
export async function hasNoticeSince(db, { lecturerId, opportunityId, kind, since }) {
  const rows = await db.find("LecturerNotification", { lecturer_id: lecturerId, opportunity_id: opportunityId, kind }, 50);
  return since ? rows.some((n) => ms(n.created_date) > since) : rows.length > 0;
}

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

export async function sendClosureNotices({ record, kind, db, save }) {
  const since = await roundStartOf(db, record.id);
  const checks = await db.find("AvailabilityCheck", { opportunity_id: record.id, delivery_status: { $ne: "draft" } }, 500);
  const skip = kind === "lecturer_selected" ? record.assigned_lecturer_id : null;
  // רק מי שקיבל בקשה בסבב הנוכחי (בקשה שנשלחה אחרי הביטול האחרון). בסבב הראשון — כולם, כמו תמיד.
  const inRound = since ? checks.filter((c) => ms(c.sent_at || c.created_date) > since) : checks;
  const lecturerIds = [...new Set(inRound.map((c) => c.lecturer_id))].filter((id) => id && id !== skip);
  if (!lecturerIds.length) return;

  const account = await db.get("Account", record.account_id);
  const date = fmtDate(record.confirmed_datetime || record.requested_date);
  const text = textFor(kind, account?.account_name || "", date);

  for (const lecturerId of lecturerIds) {
    if (await hasNoticeSince(db, { lecturerId, opportunityId: record.id, kind, since })) continue;
    const res = await save({ entity: "LecturerNotification", data: { lecturer_id: lecturerId, opportunity_id: record.id, kind, ...text } });
    if (!res.ok) return { ok: false, errors: { _form: "חלק מההודעות למרצים לא נשלחו" } };
  }
}