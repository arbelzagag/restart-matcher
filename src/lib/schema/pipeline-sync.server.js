// סנכרון הפנייה מול בקשות הזמינות — מקור אחד לחישוב השלב, להקפאת בקשות ולמועד שהשתנה.
// כל הפעולות כותבות דרך save (saveRecord), ובודקות קודם מה קיים — הרצה חוזרת לא משנה כלום.
import { isEmpty } from "@/lib/schema/fields";
import { notifyLecturer, retireClosureNotices } from "@/lib/schema/notify.server";

const PRE_ASSIGN = ["coordinating", "availability_received", "awaiting_assignment"];
// סימון פנימי בהערת הבקשה: הבקשה הוקפאה יחד עם הפנייה (ולא בוטלה ידנית) — כדי לפתוח אותה שוב כשהפנייה חוזרת.
export const FROZEN_MARK = "הבקשה הוקפאה";
const ACTIVE_STAGES = ["active"];

const fmtDay = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

// המועד הנוכחי של הפנייה, YYYY-MM-DDTHH:MM:00 (או "" כשאין תאריך ושעה).
export function oppDateTime(o) {
  const date = (o.confirmed_datetime || "").slice(0, 10) || o.requested_date || "";
  const time = (o.confirmed_datetime || "").slice(11, 16) || (o.requested_time || "").slice(0, 5);
  return date && time ? `${date}T${time}:00` : "";
}
const sameDay = (a, b) => !!a && !!b && a.slice(0, 10) === b.slice(0, 10);

// אישור זמינות תקף: ״זמין״, עם מועד שמור, והמועד הוא המועד הנוכחי של הפנייה.
export const isValidApproval = (check, opp) =>
  check.availability_request_status === "available" && !isEmpty(check.proposed_datetime) &&
  (!oppDateTime(opp) || sameDay(check.proposed_datetime, oppDateTime(opp)));

async function activeLecturerIds(db, ids) {
  const out = new Set();
  for (const id of [...new Set(ids)]) {
    const [l] = await db.find("Lecturer", { id }, 1).catch(() => []);
    if (l && ACTIVE_STAGES.includes(l.lecturer_stage)) out.add(id);
  }
  return out;
}

// השלב לפני השיבוץ נקבע רק לפי התשובות: יש מרצה פעיל שאישר את המועד הנוכחי → ממתינה לשיבוץ, אחרת ממתינה לתשובות.
export async function recomputeStage({ db, save, oppId }) {
  // קריאה טרייה (db.get שומר עותק מתחילת השמירה, לפני השינוי).
  const [opp] = await db.find("Opportunity", { id: oppId }, 1);
  if (!opp || opp.sales_status !== "approved" || !PRE_ASSIGN.includes(opp.operational_status) || !isEmpty(opp.assigned_lecturer_id)) return;
  const avail = (await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: "available" }, 100))
    .filter((c) => c.delivery_status !== "draft" && isValidApproval(c, opp));
  const live = await activeLecturerIds(db, avail.map((c) => c.lecturer_id));
  const next = avail.some((c) => live.has(c.lecturer_id)) ? "availability_received" : "coordinating";
  if (next !== opp.operational_status) return save({ entity: "Opportunity", id: opp.id, data: { operational_status: next } });
}

// הפנייה חזרה לבירור, נדחתה ל״לחזור אליהם״ או נסגרה: הבקשות הפתוחות למרצים מוקפאות (המרצה לא יכול לענות),
// והמרצה מקבל הודעה ניטרלית. withNotice=false — בלי הודעה (למשל כשנשלחת כבר הודעת ביטול משלה).
export async function freezeChecks({ db, save, opp, withNotice = true }) {
  const checks = (await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: { $ne: "cancelled" } }, 500))
    .filter((c) => c.delivery_status !== "draft");
  if (!checks.length) return;
  const account = opp.account_id ? await db.get("Account", opp.account_id).catch(() => null) : null;
  const day = fmtDay(oppDateTime(opp) || opp.requested_date);
  const what = `ההרצאה${account?.account_name ? ` ב${account.account_name}` : ""}${day ? ` בתאריך ${day}` : ""}`;
  for (const c of checks) {
    const note = [c.response_note, FROZEN_MARK].filter(Boolean).join(" · ").slice(0, 1000);
    const res = await save({ entity: "AvailabilityCheck", id: c.id, data: {
      availability_request_status: "cancelled", previous_answer: c.availability_request_status,
      previous_proposed_datetime: c.proposed_datetime || null, response_note: note,
    } }).catch(() => null);
    if (res?.ok && withNotice) {
      await notifyLecturer({ db, save, lecturerId: c.lecturer_id, opportunityId: opp.id, kind: "lecture_cancelled",
        title: "הבקשה הוקפאה",
        message: `הבקשה לגבי ${what} הוקפאה כרגע, כי הלקוח עוד לא סגר. אם היא תחזור — נעדכן אותך. תודה על הזמן!`,
        since: Date.now() }).catch(() => null);
    }
  }
}

// הפנייה חזרה להמתנה לתשובות: בקשות שהוקפאו נפתחות שוב. מי שאישר את אותו מועד — חוזר להיות ״זמין״;
// אחרת — הבקשה חוזרת להיות ממתינה עם המועד הנוכחי.
export async function unfreezeChecks({ db, save, opp }) {
  const frozen = (await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: "cancelled" }, 500))
    .filter((c) => (c.response_note || "").includes(FROZEN_MARK));
  if (!frozen.length) return;
  const live = await activeLecturerIds(db, frozen.map((c) => c.lecturer_id));
  const when = oppDateTime(opp);
  const open = new Set((await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: { $ne: "cancelled" } }, 500)).map((c) => c.lecturer_id));
  for (const c of frozen) {
    if (!live.has(c.lecturer_id) || open.has(c.lecturer_id)) continue;
    const note = (c.response_note || "").split(" · ").filter((p) => p !== FROZEN_MARK).join(" · ") || null;
    const keep = c.previous_answer && c.previous_answer !== "pending" && (!when || sameDay(c.previous_proposed_datetime, when));
    await save({ entity: "AvailabilityCheck", id: c.id, data: keep
      ? { availability_request_status: c.previous_answer, proposed_datetime: c.previous_proposed_datetime, response_note: note, previous_answer: null }
      : { availability_request_status: "pending", proposed_datetime: when || c.previous_proposed_datetime || null, response_note: note,
          alt_datetime: null, responded_at: null, previous_answer: c.previous_answer || null, sent_at: new Date().toISOString() },
    }).catch(() => null);
    // ״הבקשה הוקפאה״ / ״ההרצאה בוטלה״ כבר לא נכונות — יורדות מהמסך של המרצה.
    await retireClosureNotices({ db, save, lecturerId: c.lecturer_id, opportunityId: opp.id }).catch(() => null);
    open.add(c.lecturer_id);
  }
}

// המועד השתנה לפני השיבוץ: כל מרצה שקיבל בקשה (כולל מי שסירב) נשאל אוטומטית על המועד החדש.
// מי שהציע בדיוק את המועד החדש כמועד חלופי — מסומן ״זמין״ מיד.
export async function reaskOnDateChange({ db, save, opp }) {
  const when = oppDateTime(opp);
  if (!when || !isEmpty(opp.assigned_lecturer_id) || opp.sales_status !== "approved" || !PRE_ASSIGN.includes(opp.operational_status)) return;
  const checks = (await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: { $ne: "cancelled" } }, 500))
    .filter((c) => c.delivery_status !== "draft");
  const live = await activeLecturerIds(db, checks.map((c) => c.lecturer_id));
  for (const c of checks) {
    if (!live.has(c.lecturer_id) || isEmpty(c.proposed_datetime) || sameDay(c.proposed_datetime, when) && (c.proposed_datetime || "").slice(11, 16) === when.slice(11, 16)) continue;
    const altMatches = c.alt_datetime && (c.alt_datetime || "").slice(0, 16) === when.slice(0, 16);
    await save({ entity: "AvailabilityCheck", id: c.id, data: altMatches
      ? { availability_request_status: "available", proposed_datetime: when, alt_datetime: null, responded_at: new Date().toISOString() }
      : { availability_request_status: "pending", previous_answer: c.availability_request_status, previous_proposed_datetime: c.proposed_datetime,
          proposed_datetime: when, alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString() },
    }).catch(() => null);
  }
}
