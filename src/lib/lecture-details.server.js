// פרטי ההרצאה המלאים למרצה — לחלון ״פרטי ההרצאה״ שנפתח מכל כרטיס הרצאה באזור המרצה
// (הבקשה מהקישור, פניות אליי, ההרצאות שלי, הלוח ורשימת ההרצאות הקרובות).
//
// הרשאה: המרצה רואה הרצאה רק אם הוא משובץ אליה, או שנשלחה אליו עליה בקשת זמינות
// (לא טיוטה, ולא בקשה שניר ביטל רק לו — כמו בכרטיסי ״פניות אליי״). אחרת — null, בלי לחשוף אם ההרצאה קיימת.
//
// רשימת השדות קבועה וסגורה: בלי שום נתון כספי (סכום מוצע, שכר, תשלום), בלי הערות פנימיות,
// בלי הערות הלקוח ותשובות הטופס, בלי מקור הפנייה ובלי מרצים אחרים.
// פרטי איש הקשר — רק בהרצאה שהמרצה שובץ אליה (כמו בכרטיסים, ובהתאם להודעת השיבוץ שהוא מקבל במייל/וואטסאפ).
import { outcomeOf, cancelledForMe } from "@/lib/views.server";
import { LECTURE_STATUSES } from "@/lib/lecture-phase";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");
const CLOSED_OP = ["completed", "cancelled", "not_held"];
const CLOSED_SALES = ["did_not_happen", "future_opportunity"];

// המועד של ההזמנה עצמה: המאושר, ואם אין — המבוקש.
const oppDate = (o) => (o.confirmed_datetime ? datePart(o.confirmed_datetime) : o.requested_date || "");
const oppTime = (o) => (o.confirmed_datetime ? timePart(o.confirmed_datetime) : o.requested_time || "");

// אותן תוויות כמו בכרטיס ״פנייה שנענתה״ (AnsweredRequestRow), כדי שהמרצה יראה אותו ניסוח בכל מקום.
const ANSWERED = { available: "המועד מתאים לי", alternative: "מועד אחר", unavailable: "המועד לא מתאים לי" };
// מועד פתוח (בקשה שנשלחה בלי תאריך ושעה): אותו ניסוח כמו בכרטיס — עניין, לא זמינות.
const ANSWERED_OPEN = { available: "יש לי עניין", alternative: "הצעת מועדים", unavailable: "לא מתאים לי" };

// מצב ההרצאה מנקודת המבט של המרצה. key — לצבע בממשק; label — הטקסט בשורת ״מצב ותיאום״.
function stateOf(o, c, lecturerId) {
  if (o.assigned_lecturer_id === lecturerId) {
    if (o.operational_status === "completed") return { key: "performed", label: "ההרצאה התקיימה" };
    if (o.operational_status === "cancelled") return { key: "cancelled", label: "ההרצאה בוטלה" };
    if (o.operational_status === "not_held") return { key: "closed", label: "ההרצאה לא התקיימה" };
    return { key: "scheduled", label: "שובצת להרצאה" };
  }
  // לא משובץ — המצב נגזר מבקשת הזמינות, באותה לוגיקה כמו ״היסטוריית פניות״.
  const outcome = outcomeOf(o, c, lecturerId);
  if (outcome) return { key: outcome === "הזימון בוטל" ? "cancelled" : "closed", label: outcome };
  if (c.availability_request_status === "pending") return { key: "pending", label: "ממתין לתשובתך" };
  const answer = c.availability_request_status === "available" ? "available" : c.alt_datetime ? "alternative" : "unavailable";
  const labels = c.proposed_datetime ? ANSWERED : ANSWERED_OPEN;
  return { key: answer, label: `ענית: ${labels[answer]} · ממתין להחלטת שיבוץ` };
}

// היום לפי שעון ישראל — בקשות מוצגות בלוח רק מהיום והלאה (הרצאות — גם בעבר).
const todayIL = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

export async function lectureDetailsFor(service, lecturerId, opportunityId) {
  const E = service.entities;
  const [opps, checkRows] = await Promise.all([
    // מזהה לא תקין / לא קיים — מתנהג כמו ״לא נמצא״.
    E.Opportunity.filter({ id: opportunityId }, { limit: 1 }).catch(() => []),
    E.AvailabilityCheck.filter({ opportunity_id: opportunityId, lecturer_id: lecturerId }, { sort: "-created_date", limit: 20 }),
  ]);
  const o = rowsOf(opps)[0];
  if (!o) return null;
  const mine = o.assigned_lecturer_id === lecturerId;
  // בקשות שנשלחו בפועל. כשיש כמה (בקשה שבוטלה ונשלחה מחדש) — הפעילה קודמת, ואחריה האחרונה.
  const sent = rowsOf(checkRows).filter((c) => c.delivery_status !== "draft");
  const check = sent.find((c) => c.availability_request_status !== "cancelled") || sent[0] || null;
  if (!mine && (!check || cancelledForMe(check, o))) return null;

  const [accounts, oppValues, contacts] = await Promise.all([
    o.account_id ? E.Account.filter({ id: o.account_id }, { limit: 1 }) : [],
    E.OpportunityValue.filter({ opportunity_id: o.id }, { limit: 50 }),
    mine && o.requester_contact_id ? E.Contact.filter({ id: o.requester_contact_id }, { limit: 1 }) : [],
  ]);
  const valueIds = [...new Set(rowsOf(oppValues).map((x) => x.value_id).filter(Boolean))];
  const values = valueIds.length ? rowsOf(await E.Value.filter({ id: { $in: valueIds } }, { limit: 50 })) : [];
  const account = rowsOf(accounts)[0];
  const contact = rowsOf(contacts)[0];
  const state = stateOf(o, check || {}, lecturerId);
  const open = !mine && check && !outcomeOf(o, check, lecturerId);

  // המועד: בהרצאה שלי — של ההזמנה; בבקשה פתוחה — המועד שהוצע לי (כמו בכרטיס הפנייה);
  // בבקשה שנסגרה — של ההזמנה (כמו ב״היסטוריית פניות״). כשחסר — הצד השני כגיבוי.
  const fromCheck = open && check.proposed_datetime;
  const date = fromCheck ? datePart(check.proposed_datetime) : oppDate(o) || datePart(check?.proposed_datetime);
  const time = fromCheck ? timePart(check.proposed_datetime) : oppTime(o) || timePart(check?.proposed_datetime);

  // ״הצג בלוח״: רק אירוע שמופיע בלוח המרצה (calendar.server.js). calendarId = מזהה האירוע בלוח, כדי להדגיש אותו.
  // הרצאה שלי (משובצת או שהתקיימה, lecture-phase.js) — מופיעה בלוח בכל תאריך.
  // בקשה פתוחה שטרם ענה / ענה ״זמין״ — רק מהיום והלאה.
  const oppOpen = !o.assigned_lecturer_id && !CLOSED_OP.includes(o.operational_status) && !CLOSED_SALES.includes(o.sales_status);
  const myLecture = mine && LECTURE_STATUSES.includes(o.operational_status);
  const openRequest = open && oppOpen && ["pending", "available"].includes(check.availability_request_status);
  const calendarId = !date ? null : myLecture ? o.id : openRequest && date >= todayIL() ? check.id : null;

  // משתתפים: אחרי שההרצאה התקיימה — המספר בפועל אם נרשם; אחרת ההערכה, או הטקסט/הטווח שנמסר.
  const actual = o.operational_status === "completed" && o.actual_attendees != null;

  return {
    opportunityId: o.id,
    org: account?.account_name || "",
    customerType: account?.customer_type || "",
    topic: o.requested_topic || "",
    values: values.map((v) => v.value_name).filter(Boolean),
    date,
    time,
    format: o.lecture_format || "",
    location: o.confirmed_location || o.requested_location || "",
    // הקואורדינטות שייכות לכתובת המבוקשת — רק כשאין מיקום מאושר אחר (כמו ב-listOpportunityViews).
    locationPlaceId: o.confirmed_location ? null : o.requested_location_place_id || null,
    locationLat: o.confirmed_location ? null : o.requested_location_lat ?? null,
    locationLng: o.confirmed_location ? null : o.requested_location_lng ?? null,
    participants: actual ? o.actual_attendees : o.estimated_attendees ?? (o.attendees_text || o.attendees_range || null),
    participantsActual: actual,
    audience: o.audience_description || "",
    ...(mine
      ? {
          contact: contact?.full_name || o.requester_name || "",
          contactPhone: contact?.phone || o.requester_phone || "",
        }
      : {}),
    stateKey: state.key,
    stateLabel: state.label,
    // המועד החלופי שהמרצה הציע — רק בבקשה שעדיין פתוחה.
    altDate: open ? datePart(check.alt_datetime) : "",
    altTime: open ? timePart(check.alt_datetime) : "",
    note: open ? check.response_note || "" : "",
    calendarId,
    // מועד פתוח — בקשה פתוחה שנשלחה בלי תאריך ושעה (כמו openDate בכרטיסי הפניות).
    openDate: !!open && !check.proposed_datetime,
  };
}
