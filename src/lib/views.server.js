// ערכים מחושבים לתצוגה — לא נשמרים. כל מסך מקבל אותם מחושבים מחדש מהישויות.
import { isClosedRecord } from "@/lib/client-paid";
import { LECTURER_STAGES, toLabel } from "@/lib/lecturer-enums";
import { labelOf } from "@/lib/enum-labels";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { LECTURE_STATUSES, lecturePhase } from "@/lib/lecture-phase";
import { isDirectCheck } from "@/lib/answer-tag";
import { FROZEN_MARK } from "@/lib/schema/pipeline-sync.server";
import { intakeRequiredOf, parseFormAnswers } from "@/lib/inquiry";
import { participantsTextOf } from "@/lib/schema/enums";

// מוצג למרצה כשאין נושא הרצאה (שם הפנייה הוא שם הארגון, ולכן לא משמש כתחליף).
const TOPIC_TBD = "נושא ההרצאה טרם נקבע";
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const all = async (E, query = {}, limit = 1000) => rowsOf(await E.filter(query, { limit }));
const byId = (rows) => new Map(rows.map((r) => [r.id, r]));

// מיפוי מפורש של כל צירוף לשלב בלוח, או לסגורה. צירוף שלא מופיע כאן — לא מוכר ולא מוצג בלוח.
const CLOSED = "closed";
const STAGE_BY_SALES = {
  new: "חדשה",
  in_review: "פרטים אושרו",
  proposal: "פרטים אושרו",
  closing: "פרטים אושרו",
  did_not_happen: CLOSED,
  future_opportunity: CLOSED,
};
const STAGE_BY_APPROVED_OP = {
  not_started: "ממתין לתשובות",
  awaiting_assignment: "ממתין לתשובות",
  coordinating: "ממתין לתשובות",
  availability_received: "מרצה נבחר",
  assigned: "אושרה",
  completed: "בוצעה",
  cancelled: CLOSED,
  not_held: CLOSED,
};
// מצב בלוח: open (בעמודה פעילה), done (אחרי ההרצאה), closed, unknown.
export function boardOf(o) {
  const stage = o.sales_status === "approved" ? STAGE_BY_APPROVED_OP[o.operational_status] : STAGE_BY_SALES[o.sales_status];
  if (!stage) return { boardState: "unknown", stage: null };
  if (stage === CLOSED) return { boardState: "closed", stage: null };
  return { boardState: stage === "בוצעה" ? "done" : "open", stage };
}

// שלב לתצוגות שמחוץ ללוח עבור סגורות/לא מוכרות — כמו קודם.
const STAGE_BY_OP = {
  not_started: "פרטים אושרו",
  awaiting_assignment: "פרטים אושרו",
  coordinating: "ממתין לתשובות",
  availability_received: "מרצה נבחר",
  assigned: "אושרה",
  completed: "בוצעה",
  not_held: "בוצעה",
  cancelled: "בוצעה",
};
const legacyStageOf = (o) => (o.sales_status !== "approved" ? "חדשה" : STAGE_BY_OP[o.operational_status] || "חדשה");
export const stageOf = (o) => boardOf(o).stage || legacyStageOf(o);

const ANSWER = { available: "approved", unavailable: "declined", pending: "pending", cancelled: "cancelled" };
// סטטוס עסקי להצגה: עד האישור — סטטוס המכירה; אחרי האישור — הסטטוס התפעולי. התוויות מ-enum-labels.js.
const statusOfOpportunity = (o) =>
  o.sales_status !== "approved"
    ? { statusEnum: "sales_status", statusValue: o.sales_status }
    : { statusEnum: "operational_status", statusValue: o.operational_status };
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");

// 1+2: דירוג ומספר הרצאות — מהזדמנויות שהושלמו עם המרצה. 6: נושאים פעילים מ-LecturerTopic.
export async function lecturerStats(service) {
  const E = service.entities;
  const since = new Date();
  since.setMonth(since.getMonth() - MEASUREMENT_MONTHS);
  // ספירת ההרצאות היא תוספת: אם הספירה נכשלת (למשל בתצוגה עם נתוני בדיקה), הלוח נטען בלי המספרים.
  const count = (args) => E.Opportunity.aggregate(args).catch((error) => {
    console.error("lecturerStats: aggregate failed", error?.message || error);
    return { rows: [] };
  });
  const [done, recent, topics, values] = await Promise.all([
    count({ query: { operational_status: "completed" }, groupBy: "assigned_lecturer_id" }),
    // הרצאות שהתקיימו בתקופת המדידה (לפי מועד ההרצאה, ואם אין — מועד הסימון ״התקיימה״).
    count({
      query: {
        operational_status: "completed",
        $or: [{ confirmed_datetime: { $gte: since.toISOString() } }, { confirmed_datetime: { $exists: false }, completed_at: { $gte: since.toISOString() } }],
      },
      groupBy: "assigned_lecturer_id",
    }),
    all(E.LecturerTopic, { is_active: true }),
    all(E.Value),
  ]);
  const valueName = new Map(values.map((v) => [v.id, v.value_name]));
  const stats = new Map();
  const get = (id) => stats.get(id) || stats.set(id, { lecturesDone: 0, recentDone: 0, topics: [] }).get(id);
  for (const r of done.rows || []) if (r.assigned_lecturer_id) get(r.assigned_lecturer_id).lecturesDone = r.count;
  for (const r of recent.rows || []) if (r.assigned_lecturer_id) get(r.assigned_lecturer_id).recentDone = r.count;
  for (const t of topics) if (valueName.has(t.value_id)) get(t.lecturer_id).topics.push(valueName.get(t.value_id));
  return { stats, topicValues: values.filter((v) => v.value_type === "topic" && !v.is_hidden).map((v) => v.value_name) };
}

const EMPTY_STATS = { lecturesDone: 0, recentDone: 0, topics: [] };

export function lecturerView(l, stats) {
  return {
    id: l.id,
    name: l.full_name,
    phone: l.phone || "",
    email: l.email || "",
    user_id: l.user_id || null,
    stageKey: l.lecturer_stage,
    stage: toLabel(LECTURER_STAGES, l.lecturer_stage),
    bio: l.bio || "",
    profile_media_url: l.profile_media_url || "",
    regions: l.regions || [],
    lecture_modes: l.lecture_modes || [],
    languages: l.languages || [],
    ...(stats.get(l.id) || EMPTY_STATS),
  };
}

export async function listLecturerViews(service) {
  const [lecturers, { stats, topicValues }] = await Promise.all([all(service.entities.Lecturer), lecturerStats(service)]);
  return { lecturers: lecturers.map((l) => lecturerView(l, stats)), topicValues };
}

// נושא ההזדמנות: requested_topic + הערכים מ-OpportunityValue.
function topicOf(o, oppValues, valueName) {
  const names = oppValues.filter((x) => x.opportunity_id === o.id).map((x) => valueName.get(x.value_id)).filter(Boolean);
  return [o.requested_topic, ...names].filter(Boolean).join(" · ");
}

// 3+4: הזדמנויות עם שם הלקוח ואיש הקשר (נשלפים), והמרצים שהוזמנו (מ-AvailabilityCheck).
export async function listOpportunityViews(service, query = {}) {
  const E = service.entities;
  const opps = await all(E.Opportunity, query, 500);
  if (!opps.length) return [];
  const ids = opps.map((o) => o.id);
  const [accounts, contacts, checks, oppValues, values, feedbacks] = await Promise.all([
    all(E.Account, { id: { $in: [...new Set(opps.map((o) => o.account_id))] } }),
    all(E.Contact, { id: { $in: [...new Set(opps.map((o) => o.requester_contact_id).filter(Boolean))] } }),
    all(E.AvailabilityCheck, { opportunity_id: { $in: ids } }, 2000),
    all(E.OpportunityValue, { opportunity_id: { $in: ids } }, 2000),
    all(E.Value),
    // משוב הלקוח — רק להרצאות שהתקיימו. כשל בטעינה לא מפיל את הלוח.
    E.LectureFeedback ? all(E.LectureFeedback, { opportunity_id: { $in: opps.filter((o) => o.operational_status === "completed").map((o) => o.id) } }, 2000).catch(() => []) : [],
  ]);
  const feedbackOf = new Map();
  for (const f of [...feedbacks].sort((a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")))) feedbackOf.set(f.opportunity_id, f);
  const acc = byId(accounts);
  const con = byId(contacts);
  const valueName = new Map(values.map((v) => [v.id, v.value_name]));

  // הסתר פניות שמקושרות ללקוח שאינו קיים ב-DB — לא מציגים אותן במסך.
  return opps.filter((o) => acc.has(o.account_id)).map((o) => {
    const invited = checks
      .filter((c) => c.opportunity_id === o.id)
      .map((c) => ({
        id: c.id,
        lecturerId: c.lecturer_id,
        status: ANSWER[c.availability_request_status] || "pending",
        channel: c.delivery_channel,
        sendStatus: c.delivery_status,
        sentAt: c.sent_at,
        offeredFee: c.offered_fee ?? null,
        // המועד שאליו נשלחה הבקשה — לבדיקת תקפות אישור הזמינות לפני שיבוץ.
        proposedDate: datePart(c.proposed_datetime),
        proposedTime: timePart(c.proposed_datetime),
        altDate: datePart(c.alt_datetime),
        altTime: timePart(c.alt_datetime),
        note: c.response_note || "",
        // ניר תיעד את התשובה בשם המרצה (טלפון, וואטסאפ, פגישה) — לתגית ״אושר בשיחה״.
        answeredBy: c.answered_by || "lecturer",
        directEntry: isDirectCheck(c),
        answerChannel: c.answer_channel || null,
        // נשלחה בלי תאריך ושעה — ״מועד פתוח״.
        openDate: !c.proposed_datetime,
        // התשובה לפני העדכון האחרון (בוטלה בשיבוץ / מועד חדש) — ״אמר כן בפעם הקודמת״.
        previousAnswer: c.previous_answer || null,
      }));
    const answers = { approved: 0, declined: 0, pending: 0, interested: 0, alt: 0 };
    // מוני תשובות פעילות בלבד — טיוטות ובקשות שבוטלו אינן נספרות. ״מעוניין/ת״ במועד פתוח אינו אישור זמינות.
    invited.forEach((r) => {
      if (r.sendStatus === "draft" || answers[r.status] === undefined) return;
      // הצעת מועד חלופי (לא זמין למועד המקורי + מועד מוצע) נספרת בנפרד — היא התאמה אפשרית, לא סירוב.
      answers[r.status === "approved" && r.openDate ? "interested" : r.status === "declined" && r.altDate ? "alt" : r.status] += 1;
    });
    // המרצה שנבחר עדכן שאינו זמין (או ביטל את תשובתו) — השיבוץ בסיכון עד שניר יחליט.
    // הבקשה הפעילה של המרצה המשובץ (אחרי החלפה ייתכן שיש לו גם בקשה ישנה שבוטלה — היא לא קובעת).
    const mineAll = invited.filter((r) => r.lecturerId === o.assigned_lecturer_id);
    const assignedCheck = mineAll.find((r) => r.status === "approved") || mineAll.find((r) => r.status !== "cancelled") || mineAll[0];
    const assignedAnswer = assignedCheck?.status;
    // המרצה המשובץ התבקש לאשר מועד חדש ועוד לא ענה — לא ״בסיכון״, אלא ממתינים לאישורו.
    const awaitingReconfirm = !!o.assigned_lecturer_id && o.operational_status === "assigned" &&
      assignedAnswer === "pending" && assignedCheck?.previousAnswer === "available";
    const assignmentAtRisk = !!o.assigned_lecturer_id && o.operational_status === "assigned" &&
      !!assignedAnswer && assignedAnswer !== "approved" && !awaitingReconfirm &&
      // פתיחה מחדש אחרי ביטול: הבקשה עוד מוקפאת לרגע, זה לא ביטול של המרצה.
      !(assignedCheck.note || "").includes(FROZEN_MARK);
    const contact = con.get(o.requester_contact_id);
    const fb = feedbackOf.get(o.id);
    return {
      id: o.id,
      // מצב המשוב בלוח: none · sent (ממתין ללקוח) · received (חדש, ניר עוד לא קרא) · read.
      feedback: fb ? {
        state: fb.submitted_at ? (fb.read_at ? "read" : "received") : fb.sent_at ? "sent" : "none",
        rating: fb.rating ?? null, sentAt: fb.sent_at || null, submittedAt: fb.submitted_at || null, channel: fb.send_channel || "",
      } : { state: "none" },
      title: o.opportunity_title,
      org: acc.get(o.account_id)?.account_name || "",
      // מספר פנייה קבוע — מבדיל בין כמה פניות של אותו ארגון.
      number: o.inquiry_number || null,
      createdDate: o.created_date || "",
      // מעקב שנקבע בתיעוד הטיפול (מועד בשעון ישראל בלי אזור זמן, ומה לעשות).
      followupAt: o.next_followup_at || "",
      followupAction: o.next_action || "",
      accountId: o.account_id,
      // בלי איש קשר מקושר — הפרטים שהפונה הקליד בטופס, כדי שתמיד יהיה ברור למי לחזור.
      contact: contact?.full_name || o.requester_name || "",
      contactPhone: contact?.phone || o.requester_phone || "",
      contactEmail: contact?.email || o.requester_email || "",
      contactLinked: !!contact,
      contactReview: o.contact_review_needed === true,
      contactReviewNote: o.contact_review_note || "",
      topic: topicOf(o, oppValues, valueName),
      audience: o.audience_description || "",
      date: o.confirmed_datetime ? datePart(o.confirmed_datetime) : o.requested_date || "",
      time: o.confirmed_datetime ? timePart(o.confirmed_datetime) : o.requested_time || "",
      location: o.confirmed_location || o.requested_location || "",
      // הקואורדינטות שייכות לכתובת המבוקשת — רק כשאין מיקום מאושר אחר.
      locationPlaceId: o.confirmed_location ? null : o.requested_location_place_id || null,
      locationLat: o.confirmed_location ? null : o.requested_location_lat ?? null,
      locationLng: o.confirmed_location ? null : o.requested_location_lng ?? null,
      participants: o.estimated_attendees ?? null,
      attendeesRange: o.attendees_range || "",
      fee: o.quoted_amount ?? null,
      lecturerFee: o.lecturer_fee ?? null,
      status: stageOf(o),
      boardState: boardOf(o).boardState,
      salesStatus: o.sales_status,
      lossReason: o.loss_reason || "",
      notHeldReason: o.not_held_reason || "",
      closeNote: o.close_note || "",
      opStatus: o.operational_status,
      lecturer: o.assigned_lecturer_id || "",
      preferred: o.preferred_lecturer_ids?.length ? o.preferred_lecturer_ids : o.requested_lecturer_id ? [o.requested_lecturer_id] : [],
      fromWebsiteForm: o.inquiry_source === "website" && (o.preferred_lecturer_ids?.length || 0) > 0,
      allowAlternatives: o.allow_alternatives !== false,
      invited,
      answers,
      assignmentAtRisk,
      riskNote: assignmentAtRisk ? invited.find((r) => r.lecturerId === o.assigned_lecturer_id)?.note || "" : "",
      awaitingReconfirm,
      callNotes: o.internal_notes || "",
      isVolunteer: o.is_volunteer === true,
      noClientCharge: o.no_client_charge === true,
      executionDate: datePart(o.completed_at),
      ...statusOfOpportunity(o),
      paymentStatus: labelOf("payment_status", o.client_payment_status),
      // הושלמה (הלקוח שילם / הטיפול הסתיים) — לא מוצגת בלוח.
      closed: isClosedRecord(o),
      paymentKey: o.client_payment_status || "",
      paymentDate: o.client_payment_date || "",
      paymentAmount: o.client_payment_amount ?? null,
      paymentNote: o.client_payment_note || "",
      lecturerPaymentLabel: labelOf("payment_status", o.lecturer_payment_status, "lecturer"),
      actualAttendees: o.actual_attendees ?? null,
      source: o.inquiry_source || "",
      requestedTopic: o.requested_topic || "",
      valueNames: oppValues.filter((x) => x.opportunity_id === o.id).map((x) => valueName.get(x.value_id)).filter(Boolean),
      format: o.lecture_format || "",
      attendeesText: participantsTextOf(o.attendees_text, o.attendees_range),
      clientNotes: o.client_notes || "",
      confirmedFields: o.confirmed_fields || [],
      customerType: acc.get(o.account_id)?.customer_type || "",
      intakeRequired: intakeRequiredOf(o),
      formAnswers: parseFormAnswers(o.form_answers || []),
      valueIds: oppValues.filter((x) => x.opportunity_id === o.id).map((x) => x.value_id),
      callCompletedAt: o.call_completed_at || null,
    };
  });
}

// תוצאת הפנייה להיסטוריה. null = הפנייה עדיין בתור פעיל.
// מיוצא גם לחלון פרטי ההרצאה (lecture-details.server.js) — כדי שהמצב שם יהיה זהה לכרטיסים.
export function outcomeOf(o, c, lecturerId) {
  const assigned = o.assigned_lecturer_id || null;
  if (assigned && assigned !== lecturerId) return "הזימון נסגר";
  if (assigned === lecturerId) return o.operational_status === "completed" ? "התקיימה" : null;
  if (o.operational_status === "cancelled" || ["did_not_happen", "future_opportunity"].includes(o.sales_status)) return "הזימון בוטל";
  if (o.operational_status === "not_held") return "לא התקיימה";
  if (o.operational_status === "completed") return "התקיימה";
  if (c.availability_request_status === "cancelled") return "הזימון נסגר";
  // תשובה (זמין / לא זמין) לא מוציאה את הפנייה מהתור — אפשר לשנות עד שניר סוגר את הזימון.
  return null;
}

// בקשה שניר ביטל למרצה הזה בלבד (ההזדמנות עצמה פתוחה ולא שובצה) — נעלמת לגמרי, גם מההיסטוריה.
// מיוצא גם לחלון פרטי ההרצאה: בקשה כזו לא נפתחת שם, בדיוק כמו שהיא לא מוצגת בכרטיסים.
export const cancelledForMe = (c, o) =>
  c.availability_request_status === "cancelled" && !o.assigned_lecturer_id &&
  !["completed", "cancelled", "not_held"].includes(o.operational_status) &&
  !["did_not_happen", "future_opportunity"].includes(o.sales_status);

// 5: כרטיס בקשת זמינות למרצה — רק השדות המותרים, רק בבקשות שנשלחו אליו.
export async function listRequestCards(service, lecturerId) {
  const E = service.entities;
  const checks = rowsOf(await E.AvailabilityCheck.filter({ lecturer_id: lecturerId, delivery_status: { $ne: "draft" } }, { sort: "-created_date", limit: 200 }));
  if (!checks.length) return [];
  const opps = byId(await all(E.Opportunity, { id: { $in: [...new Set(checks.map((c) => c.opportunity_id))] } }));
  const [accounts, oppValues, values] = await Promise.all([
    all(E.Account, { id: { $in: [...new Set([...opps.values()].map((o) => o.account_id))] } }),
    all(E.OpportunityValue, { opportunity_id: { $in: [...opps.keys()] } }, 2000),
    all(E.Value),
  ]);
  const acc = byId(accounts);
  const valueName = new Map(values.map((v) => [v.id, v.value_name]));
  // פרטי איש הקשר נחשפים למרצה רק בהרצאה שהוא שובץ אליה.
  const mineContactIds = [...opps.values()].filter((o) => o.assigned_lecturer_id === lecturerId && o.requester_contact_id).map((o) => o.requester_contact_id);
  const con = byId(mineContactIds.length ? await all(E.Contact, { id: { $in: [...new Set(mineContactIds)] } }) : []);

  // בקשה ישנה שבוטלה, כשלאותו מרצה יש בקשה חדשה יותר לאותה הרצאה — לא מוצגת. קורה אחרי שחזור הרצאה שבוטלה,
  // או כשבקשה בוטלה ונשלחה שוב. בלי זה ההרצאה הייתה מופיעה פעמיים (למשל שתי שורות ״התקיימה״ בהיסטוריה).
  const newest = new Map();
  for (const c of checks) {
    const t = String(c.created_date || "");
    if (t > (newest.get(c.opportunity_id) || "")) newest.set(c.opportunity_id, t);
  }
  const superseded = (c) => c.availability_request_status === "cancelled" && String(c.created_date || "") < (newest.get(c.opportunity_id) || "");

  return checks
    .filter((c) => opps.has(c.opportunity_id) && !cancelledForMe(c, opps.get(c.opportunity_id)) && !superseded(c))
    .map((c) => {
      const o = opps.get(c.opportunity_id);
      const assigned = o.assigned_lecturer_id || null;
      return {
        id: c.id,
        // מזהה ההזמנה — לפתיחת חלון פרטי ההרצאה המלאים (מזהה הכרטיס הוא של בקשת הזמינות).
        opportunityId: o.id,
        status: ANSWER[c.availability_request_status] || "pending",
        org: acc.get(o.account_id)?.account_name || "",
        customerType: acc.get(o.account_id)?.customer_type || "",
        ...(assigned === lecturerId ? {
          contact: con.get(o.requester_contact_id)?.full_name || o.requester_name || "",
          contactPhone: con.get(o.requester_contact_id)?.phone || o.requester_phone || "",
        } : {}),
        // נושא ההרצאה לבד; הערכים שהלקוח ביקש — רשימה נפרדת (כמו ביומן המרצה).
        topic: o.requested_topic || TOPIC_TBD,
        values: oppValues.filter((x) => x.opportunity_id === o.id).map((x) => valueName.get(x.value_id)).filter(Boolean),
        format: o.lecture_format || "",
        location: o.confirmed_location || o.requested_location || "",
        audience: o.audience_description || "",
        participants: o.estimated_attendees ?? (participantsTextOf(o.attendees_text, o.attendees_range) || null),
        date: datePart(c.proposed_datetime),
        time: timePart(c.proposed_datetime),
        altDate: datePart(c.alt_datetime),
        altTime: timePart(c.alt_datetime),
        note: c.response_note || "",
        // נשלחה בלי תאריך ושעה — ״מועד פתוח״: המרצה מתבקש לסמן עניין או להציע מועדים.
        openDate: !c.proposed_datetime,
        // בקשה שעודכנה וממתינה שוב לתשובה: מועד חדש (״המועד עודכן״) או אותו מועד אחרי שיבוץ שבוטל (״חיפוש מחדש״).
        update: c.availability_request_status === "pending" && c.previous_answer
          ? {
              kind: c.previous_proposed_datetime && c.previous_proposed_datetime !== c.proposed_datetime ? "date" : "reopen",
              answer: c.previous_answer,
              date: datePart(c.previous_proposed_datetime),
              time: timePart(c.previous_proposed_datetime),
            }
          : null,
        awaitingAssignment: !assigned && ["available", "unavailable"].includes(c.availability_request_status) && !["completed", "cancelled", "not_held"].includes(o.operational_status) && !["did_not_happen", "future_opportunity"].includes(o.sales_status),
        locked: (!!assigned && assigned !== lecturerId) || ["completed", "cancelled", "not_held"].includes(o.operational_status) || o.sales_status === "did_not_happen",
        assignedToMe: assigned === lecturerId,
        outcome: outcomeOf(o, c, lecturerId),
        oppDate: o.confirmed_datetime ? datePart(o.confirmed_datetime) : o.requested_date || datePart(c.proposed_datetime),
      };
    });
}

// היסטוריית ההרצאות של מרצה: מה שהתקיים, מה שבוטל, מה שלא התקיים ומה שמתוכנן.
const HISTORY_STATUS = {
  completed: { key: "performed", label: "התקיימה" },
  cancelled: { key: "cancelled", label: "בוטלה" },
  not_held: { key: "not_held", label: "לא התקיימה" },
  assigned: { key: "scheduled", label: "מתוכננת" },
};

// בממשק המרצה: נושא ההרצאה מהשדה הייעודי בלבד, בלי ערכי הלקוח.
// שם הפנייה הוא שם הארגון (מוצג בנפרד) — לכן בלי נושא מציגים "טרם נקבע" ולא את שם הפנייה.
const lecturerTopic = (o) => o.requestedTopic || TOPIC_TBD;

// forLecturer — התצוגה שהמרצה מקבל: בלי שום נתון כספי. האדמין מקבל גם את השכר וסטטוס התשלום.
export async function listLecturerHistoryViews(service, lecturerId, { forLecturer = false } = {}) {
  const opps = await listOpportunityViews(service, {
    assigned_lecturer_id: lecturerId,
    operational_status: { $in: ["assigned", "completed", "cancelled", "not_held"] },
  });
  return opps
    .filter((o) => HISTORY_STATUS[o.opStatus])
    .map((o) => ({
      id: o.id,
      date: o.date,
      time: o.time,
      topic: forLecturer ? lecturerTopic(o) : o.topic,
      org: o.org,
      location: o.location,
      participants: o.actualAttendees ?? o.participants ?? 0,
      ...(forLecturer ? {} : { fee: o.lecturerFee, paymentStatus: o.lecturerPaymentLabel }),
      statusKey: HISTORY_STATUS[o.opStatus].key,
      statusLabel: HISTORY_STATUS[o.opStatus].label,
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

// חלונית "ההרצאות שהעביר" במאגר המרצים — רק מה שהתקיים, רק השדות שמוצגים (נושא, ארגון, תאריך, מזהה לפתיחת הליד).
// מדלג על אנשי קשר, בקשות זמינות, דירוגים ושאר סטטוסים כדי לקצר את זמן הטעינה.
export async function listPerformedLecturesLean(service, lecturerId) {
  const E = service.entities;
  const opps = await all(E.Opportunity, { assigned_lecturer_id: lecturerId, operational_status: "completed" }, 200);
  if (!opps.length) return [];
  const ids = opps.map((o) => o.id);
  const [accounts, oppValues, values] = await Promise.all([
    all(E.Account, { id: { $in: [...new Set(opps.map((o) => o.account_id))] } }),
    all(E.OpportunityValue, { opportunity_id: { $in: ids } }, 1000),
    all(E.Value),
  ]);
  const acc = byId(accounts);
  const valueName = new Map(values.map((v) => [v.id, v.value_name]));
  return opps
    .filter((o) => acc.has(o.account_id))
    .map((o) => ({
      id: o.id,
      topic: topicOf(o, oppValues, valueName),
      org: acc.get(o.account_id)?.account_name || "",
      date: o.confirmed_datetime ? datePart(o.confirmed_datetime) : o.requested_date || "",
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

// ההרצאות של המרצה: משובצות (קרובות) ושהתקיימו — בלי שום נתון כספי.
export async function listMyLectureViews(service, lecturerId) {
  const opps = await listOpportunityViews(service, { assigned_lecturer_id: lecturerId, operational_status: { $in: LECTURE_STATUSES } });
  const toLecture = (o) => ({
    id: o.id,
    // המרצה עדכן שאינו יכול — ממתין להחלטת ניר. רק המצב וההערה שלו עצמו.
    withdrawn: o.assignmentAtRisk === true,
    withdrawNote: o.assignmentAtRisk ? o.invited.find((r) => r.lecturerId === lecturerId)?.note || "" : "",
    date: o.date,
    time: o.time,
    topic: lecturerTopic(o),
    org: o.org,
    customerType: o.customerType,
    format: o.format,
    location: o.location,
    contact: o.contact,
    contactPhone: o.contactPhone,
    // בלי מספר משתתפים — null (ולא 0), כדי שהכרטיס לא יציג ״0 משתתפים״.
    participants: o.actualAttendees ?? o.participants ?? null,
  });
  return {
    // אותו כלל כמו לוח השנה של המרצה — lecture-phase.js.
    upcoming: opps.filter((o) => lecturePhase(o.opStatus) === "upcoming").map(toLecture),
    performed: opps.filter((o) => lecturePhase(o.opStatus) === "past").map(toLecture),
  };
}