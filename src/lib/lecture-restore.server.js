// שחזור הרצאה שבוטלה או פנייה ש״לא יצאה לפועל״ (מהארכיון או מדף הפנייה) — חזרה לשלב ״בירור וסגירת פרטים״.
// מה אפשר לשחזר: isRestorableRecord ב-lecture-restore.js (כולל ביטול לפני שיבוץ ו״לא יצאה לפועל״).
//
// ההחלטה: לא מחזירים את השיבוץ הישן. פרטי ההרצאה נשמרים, והמרצה נבחר מחדש בתהליך הרגיל
// (בקשות זמינות ← תשובות ← שיבוץ), עם כל הבדיקות שכבר קיימות שם (זמינות, מרצה פעיל, התנגשות באותו יום).
// לכן אין כאן בדיקות זמינות, ושום הודעה לא נשלחת בזמן השחזור — לא למרצים ולא ללקוח.
//
// נשמר: פרטי הלקוח ואיש הקשר, נושא, ערכים, אופן, מיקום, משתתפים, קהל, מחיר, הערות, מרצים מועדפים,
//        תיעוד השיחה עם הלקוח, ובקשות הזמינות הקודמות (נשארות ״בוטלה״ — לתיעוד).
// מתאפס (שייך לשיבוץ הקודם): המרצה המשובץ, המועד והמיקום המאושרים, אישור ״הלקוח אישר את הפרטים״, סיבת הביטול.
//        שכר המרצה, סטטוס התשלום למרצה, מועד אישור ההזמנה וסטטוס תשלום הלקוח (אם לא שולם) מתאפסים
//        אוטומטית בשכבת ההשלמות (autofill.server.js), כשהמרצה משתחרר וההזמנה חוזרת לשלב שלפני האישור.
// המועד המאושר חייב להתאפס: אחרת בשיבוץ הבא הוא היה גובר על מועד מעודכן (ההשלמה ממלאת אותו רק כשהוא ריק).
//
// במסך השחזור המנהל עובר על המועד, המיקום, הקהל והמחיר (RESTORE_KEYS). פרט מלא ששמר שם נחשב מאומת (V),
// ושאר הפרטים שומרים את האישור הקודם — כך אפשר לשלוח בקשות זמינות מיד אחרי השחזור.
// סיבת הביטול, המרצה הקודם והערת המנהל נרשמים ביומן הפעילות של הפנייה, כדי שההיסטוריה לא תאבד.
//
// השיחה עם הלקוח: שחזור הוא פעולה מודעת של המנהל אחרי שיחה עם הלקוח, ולכן השחזור מסמן ״השיחה התקיימה״
// (call_completed_at) כשהיא עוד לא סומנה — למשל בפנייה שבוטלה כשהייתה ״ממתינה לשיחה״. בלי הסימון שליחת
// בקשות זמינות חסומה (availability-rule.js), והכפתור ״השיחה התקיימה״ קיים רק בשלב 1, כך שהפנייה הייתה נתקעת.
// מועד שיחה קיים לא נדרס. מסך השחזור מציג שורה על כך (marksCall), והסימון נרשם גם ביומן הפעילות.
//
// הודעות למרצים: אחרי שחזור מוצלח נמחקות כל ההודעות הישנות של ההרצאה למרצים (clearLecturerNotices למטה).
//
// בקשות שהוקפאו בביטול (pipeline-sync) — החלטת רפאל, 26.12: שחזור מחזיר תמיד ל״בירור וסגירת פרטים״ ופונים מחדש למרצים.
// לכן השחזור מסיר מהן את סימון ההקפאה (dropFrozenMarks למטה), וכשההזמנה תאושר שוב הן לא ייפתחו מעצמן.
// על פנייה סגורה יש כפתור אחד, ״החזרת הפנייה״ (RestoreLectureButton), ובו שתי דרכים: ״נסגרה בטעות״ — הכול חוזר כמו
// שהיה (adminReopenInquiry); ״הלקוח חזר״ — השחזור שכאן: מתחילים מבירור עם בחירת מרצה מחדש.
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { makeDb } from "@/lib/schema/db.server";
import { FROZEN_MARK } from "@/lib/schema/pipeline-sync.server";
import { formFromRecord, formatErrorsOf, opportunityPatchOf, validConfirmed } from "@/lib/inquiry";
import { labelOf } from "@/lib/enum-labels";
import { RESTORE_KEYS, isLectureRecord, isRestorableRecord } from "@/lib/lecture-restore";

// היום לפי שעון ישראל, YYYY-MM-DD.
const todayIL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");
const fmtDay = (d) => (d ? d.split("-").reverse().join("/") : "");
const canon = (v) => JSON.stringify(v === undefined || v === "" ? null : v);
const fail = (message) => ({ ok: false, errors: { _form: message } });
// הסטטוס לפני השחזור, כשזו פנייה ולא הרצאה (ליומן הפעילות).
const droppedLabel = (opp) => (opp.sales_status === "did_not_happen" ? "לא יצאה לפועל" : "בוטלה לפני שיבוץ");

// שדות ההזדמנות שנגזרים מפרטי מסך השחזור (המיפוי עצמו — opportunityPatchOf, כמו בשמירת דף הפנייה).
const DETAIL_FIELDS = [
  "requested_date", "requested_time", "lecture_format", "requested_location",
  "estimated_attendees", "attendees_text", "audience_description", "quoted_amount", "currency",
];

// הרצאה בהתנדבות — בלי מחיר ללקוח (כלל תהליך), ולכן גם בלי שדה מחיר במסך.
const keysFor = (opp) => (opp.is_volunteer === true ? RESTORE_KEYS.filter((k) => k !== "fee") : RESTORE_KEYS);

// ההודעות הישנות של ההרצאה למרצים (״מחכה לך הרצאה חדשה״, ״ההרצאה בוטלה״, ״הפעם זה לא הסתדר״ וכו׳) נמחקות.
// הסיבה: מנגנון ההודעות (notify.server.js) שומר הודעה אחת מכל סוג לכל מרצה בכל הרצאה, ולא שולח שוב הודעה שכבר
// קיימת. אחרי השחזור ההרצאה מתחילה מחדש, ולכן בלי המחיקה מרצה ששובץ שוב לא היה מקבל ״מחכה לך הרצאה חדשה״
// (וההודעה ״בוטלה״ הייתה נשארת אצלו), וביטול נוסף לא היה מגיע למי שכבר קיבל הודעת ביטול.
// ההיסטוריה (ביטול, שחזור, המרצה הקודם) נשמרת ביומן הפעילות של הפנייה. מחזיר false אם חלק מהמחיקות נכשלו.
async function clearLecturerNotices(service, opportunityId) {
  const notices = await makeDb(service).find("LecturerNotification", { opportunity_id: opportunityId }, 500).catch(() => null);
  if (!notices) return false;
  let ok = true;
  for (const n of notices) {
    const res = await deleteRecord({ service, entity: "LecturerNotification", id: n.id }).catch(() => null);
    if (!res?.ok) ok = false;
  }
  return ok;
}

// הבקשות הישנות נשארות ״בוטלה״ (לתיעוד), אבל בלי סימון ההקפאה — אחרת unfreezeChecks היה פותח אותן אחרי אישור חוזר.
async function dropFrozenMarks(service, opportunityId, actor) {
  const checks = await makeDb(service).find("AvailabilityCheck", { opportunity_id: opportunityId, availability_request_status: "cancelled" }, 500).catch(() => null);
  if (!checks) return false;
  let ok = true;
  for (const c of checks) {
    if (!(c.response_note || "").includes(FROZEN_MARK)) continue;
    const note = c.response_note.split(" · ").filter((p) => p !== FROZEN_MARK).join(" · ") || null;
    const res = await saveRecord({ service, entity: "AvailabilityCheck", id: c.id, data: { response_note: note }, mode: "app", actor }).catch(() => null);
    if (!res?.ok) ok = false;
  }
  return ok;
}

function blockersOf(opp) {
  if (!isRestorableRecord(opp)) return ["כבר אי אפשר לשחזר: הפנייה כבר לא במצב ״בוטלה״ או ״לא יצאה לפועל״, כנראה שמישהו עדכן אותה בינתיים. רעננו את המסך"];
  // תשלומים שכבר בוצעו — נדיר (למשל דמי ביטול). מטפלים בזה ידנית, בלי למחוק תיעוד תשלום:
  // שחרור המרצה מאפס את סטטוס התשלום אליו גם כשהוא ״שולם״, ותשלום לקוח מותר רק בהזמנה שאושרה (כלל שלמות),
  // כך שהחזרה לשלב שלפני האישור הייתה נכשלת או מוחקת את הסימון.
  if (opp.lecturer_payment_status === "paid")
    return ["המרצה כבר קיבל תשלום על ההרצאה שבוטלה, ושחזור היה מוחק את סימון התשלום. יש לטפל בזה ידנית"];
  if (opp.client_payment_status === "paid")
    return ["הלקוח כבר שילם על ההרצאה שבוטלה, ולכן אי אפשר להחזיר אותה לשלב שלפני אישור ההזמנה. יש לטפל בזה ידנית"];
  return [];
}

// שגיאת שמירה על שדה שלא מוצג במסך השחזור (למשל כלל תהליך) — עוברת להודעה הכללית במסך, כדי שהכפתור
// לא ייראה כאילו לא קרה כלום.
function shownErrors(res, keys) {
  const errors = { ...(res.errors || {}) };
  const hidden = Object.keys(errors).filter((k) => k !== "_form" && !keys.includes(k));
  if (!hidden.length) return { ok: false, errors: Object.keys(errors).length ? errors : { _form: "השחזור נכשל" } };
  const texts = hidden.map((k) => errors[k]);
  hidden.forEach((k) => delete errors[k]);
  errors._form = [errors._form, ...texts].filter(Boolean).join(" · ");
  return { ok: false, errors };
}

async function load(service, id) {
  const E = service.entities;
  const opp = await E.Opportunity.get(id).catch(() => null);
  if (!opp) return null;
  const [account, contact, lecturer] = await Promise.all([
    opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
    opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    opp.assigned_lecturer_id ? E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null) : null,
  ]);
  return { opp, account, contact, lecturer };
}

// הפרטים כפי שהיו ברגע הביטול: המועד והמיקום המאושרים גוברים על המבוקשים — כך הוצגה ההרצאה.
function formAtCancel({ opp, account, contact }) {
  const form = formFromRecord(opp, account, contact);
  if (opp.confirmed_datetime) {
    form.date = datePart(opp.confirmed_datetime);
    form.time = timePart(opp.confirmed_datetime) || form.time;
  }
  if (opp.confirmed_location) form.location = opp.confirmed_location;
  return form;
}

// מה שמסך השחזור צריך: הפרטים למילוי מראש, מה היה לפני הביטול, ומה חוסם (אם בכלל).
export async function restorePreview(service, id) {
  const data = await load(service, id);
  if (!data) return fail("הפנייה לא נמצאה");
  const { opp, account, lecturer } = data;
  const form = formAtCancel(data);
  const keys = keysFor(opp);
  const lecture = isLectureRecord(opp);
  return {
    ok: true,
    blockers: blockersOf(opp),
    today: todayIL(),
    // lecture = הרצאה שבוטלה אחרי שיבוץ; inquiry = פנייה שבוטלה לפני שיבוץ / ״לא יצאה לפועל״ (משנה רק טקסטים).
    kind: lecture ? "lecture" : "inquiry",
    // השחזור יסמן ״השיחה התקיימה״ (ראו למעלה).
    marksCall: !opp.call_completed_at,
    org: account?.account_name || opp.requester_name || "",
    topic: opp.requested_topic || "",
    lecturerName: lecture ? lecturer?.full_name || "" : "",
    lossReason: opp.loss_reason ? labelOf("loss_reason", opp.loss_reason) : "",
    keys,
    fields: Object.fromEntries(keys.map((k) => [k, form[k] ?? ""])),
  };
}

// user — המנהל שמשחזר (נרשם ביומן הפעילות). fields — רק מפתחות מ-RESTORE_KEYS; note — הערה ליומן.
export async function restoreLecture(service, { id, fields = {}, note = "" }, user) {
  const data = await load(service, id);
  if (!data) return fail("הפנייה לא נמצאה");
  const { opp, lecturer } = data;
  const lecture = isLectureRecord(opp);
  const blockers = blockersOf(opp);
  if (blockers.length) return fail(blockers[0]);

  const keys = keysFor(opp);
  const edits = Object.fromEntries(keys.filter((k) => k in fields).map((k) => [k, String(fields[k] ?? "").trim()]));
  const form = { ...formAtCancel(data), ...edits };
  // בודקים רק את הפרטים שבמסך השחזור. הטלפון והאימייל של איש הקשר לא נשמרים בשחזור, ולכן ערך ישן ולא תקין
  // שם לא חוסם אותו (קודם הוא חסם בלי שום הודעה במסך, כי השגיאה הייתה על שדה שלא מוצג).
  const errors = Object.fromEntries(Object.entries(formatErrorsOf(form)).filter(([k]) => keys.includes(k)));
  if (form.date && !errors.date && form.date < todayIL()) errors.date = "המועד כבר עבר. יש לבחור מועד עתידי, או להשאיר ריק אם עוד לא נקבע";
  if (Object.keys(errors).length) return { ok: false, errors };

  // V: האישורים הקודמים נשמרים, ופרטי מסך השחזור מאומתים (פרט ריק מאבד את האישור).
  const confirmed = validConfirmed(form, [...new Set([...(opp.confirmed_fields || []), ...keys])]);
  const details = opportunityPatchOf(form, confirmed);
  const patch = {
    // = שלב 2 (STAGE_PATCH ב-inquiry-fns.js): ״בירור וסגירת פרטים״.
    sales_status: "in_review",
    operational_status: "not_started",
    assigned_lecturer_id: null,
    confirmed_datetime: null,
    confirmed_location: null,
    loss_reason: null,
    ...(opp.close_note ? { close_note: null } : {}),
    client_details_confirmed_at: null,
    client_details_confirmed_by: null,
    confirmed_fields: details.confirmed_fields,
  };
  const marksCall = !opp.call_completed_at;
  if (marksCall) patch.call_completed_at = new Date().toISOString();
  for (const f of DETAIL_FIELDS) if (f in details) patch[f] = details[f];
  if (opp.is_volunteer === true) { delete patch.quoted_amount; delete patch.currency; }
  // כמו בשמירת דף הפנייה: מיקום שהשתנה מאבד את הנקודה במפה, ומטבע קיים לא נדרס.
  if (canon(patch.requested_location) !== canon(opp.requested_location)) {
    patch.requested_location_place_id = null;
    patch.requested_location_lat = null;
    patch.requested_location_lng = null;
  }
  if (opp.currency && patch.quoted_amount != null) delete patch.currency;

  const actor = { userId: user.id, isAdmin: true };
  const res = await saveRecord({ service, entity: "Opportunity", id: opp.id, data: patch, actor });
  if (!res.ok) return shownErrors(res, keys);
  // רק אחרי שהשחזור נשמר. כישלון במחיקה לא מבטל את השחזור — מוצגת אזהרה.
  const cleared = await clearLecturerNotices(service, opp.id);
  const unmarked = await dropFrozenMarks(service, opp.id, { system: true });

  // הערת היומן: הכותרות מודגשות בתחביר markdown (**כותרת:**). כרגע יומן הפעילות מציג את הטקסט כמו שהוא
  // (markdown גולמי, עם הכוכביות) — כך הוחלט. אם בעתיד היומן יציג markdown, ההדגשה תופיע בלי לשנות את ההערות.
  const when = [fmtDay(form.date), form.time].filter(Boolean).join(" בשעה ");
  const summary = [
    `${lecture ? "ההרצאה" : "הפנייה"} שוחזרה מהארכיון לשלב ״בירור וסגירת פרטים״.`,
    !lecture && `**הסטטוס לפני השחזור:** ${droppedLabel(opp)}.`,
    opp.loss_reason && `**סיבת הביטול הקודם:** ${labelOf("loss_reason", opp.loss_reason)}.`,
    opp.close_note && `**הערת הביטול:** ${opp.close_note}`,
    lecture && lecturer?.full_name && `**המרצה ששובץ לפני הביטול:** ${lecturer.full_name}. השיבוץ לא חזר, ויש לפנות שוב למרצים.`,
    marksCall && "**השיחה עם הלקוח:** סומנה כהתקיימה בשחזור.",
    when && `**המועד אחרי השחזור:** ${when}.`,
    note.trim() && `**הערה:** ${note.trim()}`,
  ].filter(Boolean).join("\n");
  const logged = await saveRecord({
    service,
    entity: "CustomerActivity",
    data: {
      opportunity_id: opp.id,
      activity_type: "internal_note",
      outcome: "no_change",
      summary,
      author_id: user.id,
      author_name: user.full_name || user.email || "",
    },
    actor,
  }).catch(() => ({ ok: false }));
  const what = lecture ? "ההרצאה" : "הפנייה";
  const problems = [!logged.ok && "הרישום ביומן הפעילות נכשל", !cleared && "חלק מההודעות הישנות למרצים לא נמחקו", !unmarked && "חלק מהבקשות הישנות למרצים עלולות להיפתח שוב"].filter(Boolean);
  return problems.length ? { ok: true, warning: `${what} שוחזרה, אבל ${problems.join(", ו")}` } : { ok: true };
}
