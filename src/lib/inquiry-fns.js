// פונקציות שרת לעמוד הפנייה: שמירת פרטים, מעבר שלב ושליחת בקשות זמינות — הכל דרך שכבת השמירה.
import { CLOSE_NOTE_MAX, LOSS_REASONS } from "@/lib/close-reasons";
import { FROZEN_MARK, unfreezeChecks } from "@/lib/schema/pipeline-sync.server";
import { makeDb } from "@/lib/schema/db.server";
import { sendReopenedNotice } from "@/lib/schema/assignment-notice.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { formFromRecord, missingOf, opportunityPatchOf, participantsRangeOf, FIELD_KEYS, intakeRequiredOf, excludedOf, intakeErrorsOf, isIndividual, isFilled, formatErrorsOf } from "@/lib/inquiry";
import { MAX_LECTURERS, MAX_VALUES } from "@/lib/contact-form-defaults";
import { stageOf } from "@/lib/views.server";
import { stageByStatus } from "@/lib/stages";
import { sendBlockersOf } from "@/lib/availability-rule";
import { resendTargets } from "@/lib/date-resend";
import { findContact, currentAccountOf, linkOf } from "@/lib/client-match.server";
import { slotError, pastDateError } from "@/lib/schedule-rules";
import { isDateChange, isActiveReason } from "@/lib/answer-reasons";
import { loadReasons } from "@/lib/reasons.server";

const NUDGE_COOLDOWN_HOURS = 6;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const canon = (v) => JSON.stringify(v ?? null);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const MARKED_CANCELLED = "ניר סימן מהלוח: המרצה ביטל";

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  const save = (entity, id, data, extra = {}) => saveRecord({ service, entity, id, data, actor: { ...actor, ...extra } });
  return { service, save };
}

async function loadInquiry(service, id) {
  const opp = await service.entities.Opportunity.get(id);
  const [account, contact, checks] = await Promise.all([
    service.entities.Account.get(opp.account_id).catch(() => null),
    opp.requester_contact_id ? service.entities.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    service.entities.AvailabilityCheck.filter({ opportunity_id: id, availability_request_status: { $ne: "cancelled" } }, { limit: 200 }),
  ]);
  const form = formFromRecord(opp, account, contact);
  const complete = missingOf(form, opp.confirmed_fields || [], excludedOf(intakeRequiredOf(opp))).length === 0;
  const sent = rowsOf(checks).filter((c) => c.delivery_status !== "draft");
  return { opp, account, contact, checks: rowsOf(checks), sent, complete };
}

const text = (n) => z.string().max(n);
// ערכים: עד MAX_VALUES, כמו בעורך. מרצים מבוקשים: עד MAX_LECTURERS.
const ids = (max) => z.array(z.string().min(1).max(64)).max(max);
const formSchema = z.object({
  customerType: z.enum(["", "individual", "organization"]), valueIds: ids(MAX_VALUES), preferredIds: ids(MAX_LECTURERS),
  orgName: text(200), contactName: text(120), phone: text(40), email: text(160), topic: text(300),
  format: z.enum(["", "physical", "virtual"]), date: text(10), time: text(5), location: text(300),
  participants: text(60), audience: text(2000), fee: text(12), clientNotes: text(4000), notes: text(8000),
  confirmed: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length),
  // שמירת קבוצה מפורשת: הפרטים המלאים בקבוצה מאומתים גם בלי שינוי (למשל פרטים שהגיעו מהטופס).
  verify: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length).optional(),
});

export const adminSaveInquiry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    form: formSchema,
    // שינוי של תאריך או שעה שכבר נקבעו: מי ביקש (חובה) — מפתח מרשימת הסיבות בהגדרות.
    dateChangeReason: z.string().min(1).max(32).optional(),
  }))
  .handler(async ({ data, context }) => {
    const f = data.form;
    const { service, save } = adminCtx(context);
    const { opp, account, contact } = await loadInquiry(service, data.id);
    // שדה חובה של מסלול הקליטה אינו מתרוקן בעריכה.
    // (רק שדה שהיה מלא — פנייה ישנה שחסר בה פרט עדיין נשמרת.)
    const before = formFromRecord(opp, account, contact);
    // מועד חדש: לא תאריך שעבר, ושעה בין 08:00 ל-23:00. מועד שלא השתנה נשמר כרגיל.
    const format = formatErrorsOf(f, before);
    if (Object.keys(format).length) return { ok: false, errors: format };
    const dateChanged = isDateChange(before, f);
    if (dateChanged) {
      if (!data.dateChangeReason) return { ok: false, errors: { dateChangeReason: "יש לבחור מי ביקש לשנות את המועד" } };
      if (!isActiveReason(await loadReasons(service, "date_change_reasons"), data.dateChangeReason))
        return { ok: false, errors: { dateChangeReason: "הסיבה הזו כבר לא ברשימה" } };
    }
    const links = rowsOf(await service.entities.OpportunityValue.filter({ opportunity_id: opp.id }, { limit: 50 }));
    const required = Object.fromEntries(Object.entries(intakeErrorsOf(f, intakeRequiredOf(opp)))
      .filter(([k]) => isFilled(before, k) || (k === "phone" && isFilled(before, "email")) || (k === "valueIds" && links.length > 0)));
    if (Object.keys(required).length) return { ok: false, errors: required };

    // לקוח פרטי: שם הלקוח = שם איש הקשר. ארגון: שם הארגון.
    const accountName = (isIndividual(f) ? f.contactName : f.orgName).trim();
    if (account) {
      const patch = {};
      if (accountName && accountName !== account.account_name) patch.account_name = accountName;
      if (f.customerType && f.customerType !== account.customer_type) patch.customer_type = f.customerType;
      if (Object.keys(patch).length) {
        const res = await save("Account", account.id, patch);
        if (!res.ok) return res;
      }
    }

    // הערכים שנבחרו — קישורים לקטלוג המשותף.
    for (const l of links.filter((l) => !f.valueIds.includes(l.value_id))) await service.entities.OpportunityValue.delete(l.id);
    for (const value_id of f.valueIds.filter((v) => !links.some((l) => l.value_id === v))) {
      const res = await save("OpportunityValue", undefined, { opportunity_id: opp.id, value_id });
      if (!res.ok) return res;
    }

    const contactData = { full_name: f.contactName.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null };
    let contactId = opp.requester_contact_id || null;
    if (contact) {
      const patch = Object.fromEntries(Object.entries(contactData).filter(([k, v]) => canon(contact[k] || null) !== canon(v) && !(k === "full_name" && !v)));
      if (Object.keys(patch).length) {
        const res = await save("Contact", contact.id, patch);
        if (!res.ok) return res;
      }
    } else if (!opp.contact_review_needed && contactData.full_name && (contactData.phone || contactData.email)) {
      // איש קשר קיים (לפי אימייל / טלפון) משמש שוב. אם הוא משויך כרגע ללקוח אחר — השיוך לא משתנה מכאן.
      const existing = await findContact(service, contactData);
      const current = existing && (await currentAccountOf(service, existing.id));
      if (current?.id === opp.account_id) contactId = existing.id;
      else if (!current) {
        let id = existing?.id;
        if (!id) {
          const res = await save("Contact", undefined, { ...contactData, contact_status: "active" });
          if (!res.ok) return res;
          id = res.record.id;
        }
        const old = existing && (await linkOf(service, id, opp.account_id));
        const link = old
          ? await save("ContactAccount", old.id, { contact_account_status: "current" })
          : await save("ContactAccount", undefined, { contact_id: id, account_id: opp.account_id, contact_account_status: "current" });
        if (!link.ok) return fail("איש הקשר כבר משויך ללקוח אחר — עדכנו את השיוך בכרטיס הלקוח");
        contactId = id;
      }
    }

    // מאושר = פרט מלא ותקין שנשמר בידי המנהל: אישור קודם נשמר, ערך שהמנהל הזין או עדכן מאושר בשמירה,
    // ושמירת קבוצה (verify) מאמתת גם פרטים שהגיעו מהטופס בלי שינוי. פרט שהתרוקן מאבד את האישור.
    const beforeForm = formFromRecord(opp, account, contact);
    const same = (a, b) => String(a ?? "") === String(b ?? "");
    const prior = new Set(opp.confirmed_fields || []);
    const verify = new Set(f.verify || []);
    const confirmedNow = FIELD_KEYS.filter((k) => isFilled(f, k) && (prior.has(k) || verify.has(k) || !same(beforeForm[k], f[k])));
    const next = { ...opportunityPatchOf(f, confirmedNow), requester_contact_id: contactId };
    const range = participantsRangeOf(beforeForm.participants, f.participants);
    if (range) next.attendees_range = range;
    // בלי איש קשר מקושר, הפרטים שבפנייה עצמה הם מה שניר רואה — עריכה שלהם נשמרת שם.
    if (!contactId) Object.assign(next, { requester_name: contactData.full_name, requester_phone: contactData.phone, requester_email: contactData.email });
    if (canon(next.requested_location) !== canon(opp.requested_location)) {
      next.requested_location_place_id = null;
      next.requested_location_lat = null;
      next.requested_location_lng = null;
    }
    if (opp.currency && next.quoted_amount != null) delete next.currency;
    // הרצאה משובצת: שינוי ידני של המועד מעדכן גם את המועד המאושר (שלפיו נבדק אם ההרצאה כבר התקיימה).
    if (opp.confirmed_datetime && f.date) {
      const dt = `${f.date}T${f.time || String(opp.confirmed_datetime).slice(11, 16)}:00`;
      if (dt !== String(opp.confirmed_datetime).slice(0, 19)) next.confirmed_datetime = dt;
    }
    const changes = Object.fromEntries(Object.entries(next).filter(([k, v]) => canon(opp[k]) !== canon(v)));
    if (!Object.keys(changes).length) return { ok: true };
    const res = await save("Opportunity", opp.id, changes, dateChanged ? { dateChangeReason: data.dateChangeReason } : {});
    if (!res.ok) return res;
    // Base44 מתעלם בשקט משדה שעוד לא פורסם — בודקים שהסיבה באמת נשמרה ביומן.
    if (dateChanged && res.log?.date_change_reason !== data.dateChangeReason)
      return { ok: true, warning: "המועד נשמר, אבל ״מי ביקש״ לא נשמר. צריך לפרסם מחדש את האפליקציה ב-Base44" };
    return { ok: true };
  });

// שלבי הפנייה: 1 ממתינה לשיחה · 2 בירור וסגירת פרטים · 3 ממתינה לתשובות · 4 ממתינה לשיבוץ · 5 מתוכננת · 6 התקיימה.
// חזרה אחורה שומרת את בקשות הזמינות ושאר הפרטים. שיבוץ קיים משתחרר רק דרך adminReleaseAssignment (release-fns.js).
const STAGE_PATCH = {
  1: { sales_status: "new", operational_status: "not_started" },
  2: { sales_status: "in_review", operational_status: "not_started" },
  3: { sales_status: "approved", operational_status: "coordinating" },
  4: { operational_status: "availability_received" },
  5: { operational_status: "assigned" },
  6: { operational_status: "completed" },
};

// היום לפי שעון ישראל, YYYY-MM-DD.
const todayIL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
const fmtDay = (d) => d.split("-").reverse().join("/");

// מעבר לשלב 6 — רק מהזמנה מתוכננת, עם מרצה משובץ, מועד שהגיע ומספר משתתפים בפועל.
function heldErrorOf(opp, current, attendees) {
  if (current !== 5 || opp.operational_status !== "assigned") return fail("אפשר לסמן שההרצאה התקיימה רק בהזמנה מתוכננת");
  if (!opp.assigned_lecturer_id) return fail("לא שובץ מרצה להרצאה");
  const day = String(opp.confirmed_datetime || opp.requested_date || "").slice(0, 10);
  if (!day) return fail("לא נקבע מועד להרצאה. יש לעדכן את המועד בפרטי ההזמנה");
  if (day > todayIL()) return fail(`מועד ההרצאה (${fmtDay(day)}) עוד לא הגיע. אם ההרצאה התקיימה במועד אחר, יש לעדכן את המועד בפרטי ההזמנה`);
  if (attendees == null) return { ok: false, errors: { actual_attendees: "יש להזין את מספר המשתתפים בפועל" } };
  return null;
}

export const adminInquiryStage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    action: z.enum(["call_done", "set"]),
    stage: z.number().int().min(1).max(6).optional(),
    actual_attendees: z.number().int().min(0).max(100000).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, sent: activeSent, complete } = await loadInquiry(service, data.id);
    // בקשות שהוקפאו כשהפנייה חזרה לבירור נחשבות כנשלחו — הן נפתחות שוב במעבר להמתנה לתשובות.
    const frozen = rowsOf(await service.entities.AvailabilityCheck.filter({ opportunity_id: opp.id, availability_request_status: "cancelled" }, { limit: 200 }))
      .filter((c) => (c.response_note || "").includes(FROZEN_MARK));
    const sent = [...activeSent, ...frozen];
    const current = stageByStatus(stageOf(opp)).num;

    const patch = {};
    let stage = data.stage;
    if (data.action === "set" && stage === 6) {
      const error = heldErrorOf(opp, current, data.actual_attendees);
      if (error) return error;
      const res = await save("Opportunity", opp.id, { ...STAGE_PATCH[6], actual_attendees: data.actual_attendees });
      return res.ok ? { ok: true, stage } : res;
    }
    if (data.action === "set" && !stage) return fail("לא נבחר שלב");
    // חזרה משלב ״התקיימה״ — מספר המשתתפים בפועל נמחק (שייך רק להרצאה שהתקיימה).
    if (current === 6 && stage < 6) patch.actual_attendees = null;
    if (data.action === "call_done") {
      if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");
      // סימון חוזר לא דורס את מועד השיחה המקורי, ופנייה שכבר עברה את הבירור לא חוזרת אחורה.
      if (!opp.call_completed_at) patch.call_completed_at = new Date().toISOString();
      stage = current >= 3 ? current : complete && sent.length ? 3 : 2;
      if (!Object.keys(patch).length && stage === current) return { ok: true, stage };
    } else if (stage > current && stage > 3) {
      return fail("ההתקדמות לשיבוץ נעשית מאזור השיבוץ, לפי תשובות המרצים");
    }
    // שיבוץ קיים לא משתחרר במעבר שלב: ביטול שיבוץ הוא פעולה מפורשת (״החלפת מרצה״) עם סיבה והודעה למרצה.
    if (stage <= 4 && opp.assigned_lecturer_id) return fail("יש מרצה משובץ. כדי לחזור אחורה, בטלו קודם את השיבוץ (״החלפת מרצה״)");
    // המעבר מפנייה חדשה לבירור וסגירת פרטים נפתח רק אחרי שסומן שהשיחה עם הלקוח התקיימה.
    if (stage >= 2 && opp.sales_status === "new" && !opp.call_completed_at && !patch.call_completed_at) {
      return fail("המעבר לבירור וסגירת פרטים נפתח אחרי סימון «השיחה התקיימה»");
    }
    // התקדמות לשלב 3 = ממתינה לתשובות מרצים, גם אם חלק מהמרצים כבר השיבו.
    if (stage === 3 && current < 3) {
      if (!complete) return fail("כדי לעבור להמתנה לתשובות יש להשלים את פרטי ההזמנה");
      if (!sent.length) return fail("עדיין לא נשלחו בקשות זמינות למרצים");
    }
    // שלבים 3–4 נקבעים לפי התשובות (ממתינה לתשובות / ממתינה לשיבוץ) — לא נדרסים כשכבר נמצאים ביניהם.
    if (stage === 3 && current === 4) Object.assign(patch, { operational_status: "coordinating" });
    else if (!(stage === 3 && current === 3)) Object.assign(patch, STAGE_PATCH[stage]);
    const res = Object.keys(patch).length ? await save("Opportunity", opp.id, patch) : { ok: true };
    if (!res.ok) return res;
    // השלב בפועל אחרי החישוב לפי התשובות (למשל: יש מרצה שאישר → ממתינה לשיבוץ).
    const after = await service.entities.Opportunity.get(opp.id);
    return { ok: true, stage: stageByStatus(stageOf(after)).num };
  });

// ביטול הרצאה בכל שלב. הזמנה שאושרה → בוטלה; שעוד לא אושרה → לא יצאה לפועל.
// בקשות הזמינות הפתוחות נסגרות וכל מי שהוזמן מקבל עדכון באפליקציה (בשכבת האוטומציה).
export const adminCancelLecture = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    loss_reason: z.enum(LOSS_REASONS),
    note: z.string().trim().max(CLOSE_NOTE_MAX).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.operational_status === "cancelled" || opp.sales_status === "did_not_happen") return fail("ההרצאה כבר בוטלה");
    if (opp.operational_status === "completed") return fail("ההרצאה כבר התקיימה — אי אפשר לבטל אותה");
    const patch = opp.sales_status === "approved"
      ? { operational_status: "cancelled", loss_reason: data.loss_reason }
      : { sales_status: "did_not_happen", operational_status: "not_started", loss_reason: data.loss_reason };
    if (data.note) patch.close_note = data.note;
    const res = await save("Opportunity", opp.id, patch);
    return res.ok ? { ok: true } : res;
  });

const notHeldSummary = (r) => (["client_cancelled", "lecturer_cancelled"].includes(r) ? r : "other");

// מהלוח, אחרי מועד ההרצאה: ההרצאה לא התקיימה. אותם תנאים כמו ״התקיימה״ (הזמנה מתוכננת שמועדה הגיע).
// הסיבה — מאותה רשימה כמו בביטול הרצאה (loss_reason). בשדה הישן not_held_reason נשמר הסיכום:
// הלקוח ביטל / המרצה ביטל / אחר — כדי שמסכים ודוחות ישנים ימשיכו לעבוד. הפנייה נסגרת ויוצאת מהלוח.
export const adminMarkNotHeld = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    reason: z.enum(LOSS_REASONS),
    note: z.string().trim().max(CLOSE_NOTE_MAX).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    const error = heldErrorOf(opp, stageByStatus(stageOf(opp)).num, 0);
    if (error) return error;
    const patch = { operational_status: "not_held", loss_reason: data.reason, not_held_reason: notHeldSummary(data.reason) };
    if (data.note) patch.close_note = data.note;
    const res = await save("Opportunity", opp.id, patch);
    return res.ok ? { ok: true } : res;
  });

// התשלום התקבל מהלקוח — רק אחרי שההרצאה התקיימה ורק כשיש חיוב. נשמרים תאריך, סכום והערה.
// received: false — סומן בטעות: חוזר ל״ממתין לתשלום״ והפרטים מתנקים (autofill). שום הודעה לא נשלחת.
export const adminSetClientPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    received: z.boolean(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    amount: z.number().positive().max(10000000).optional(),
    note: z.string().max(500).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.operational_status !== "completed") return fail("אפשר לסמן תשלום רק אחרי שההרצאה התקיימה");
    if (opp.is_volunteer === true || opp.no_client_charge === true) return fail("ההרצאה ללא חיוב ללקוח");
    if (!data.received) {
      const res = await save("Opportunity", opp.id, { client_payment_status: "pending" });
      return res.ok ? { ok: true } : res;
    }
    if (!data.date) return { ok: false, errors: { client_payment_date: "יש להזין תאריך" } };
    if (data.date > todayIL()) return { ok: false, errors: { client_payment_date: "תאריך התשלום לא יכול להיות בעתיד" } };
    if (!data.amount) return { ok: false, errors: { client_payment_amount: "יש להזין סכום" } };
    const res = await save("Opportunity", opp.id, {
      client_payment_status: "paid", client_payment_date: data.date, client_payment_amount: data.amount,
      client_payment_note: data.note?.trim() || null, ...(opp.currency ? {} : { currency: "ILS" }),
    });
    return res.ok ? { ok: true } : res;
  });

// מהלוח: המרצה המשובץ הודיע לניר (בטלפון, בוואטסאפ) שהוא מבטל. נרשם כאילו המרצה עדכן באפליקציה —
// תשובת הזמינות שלו הופכת ל״לא זמין״, והשיבוץ מסומן ״בסיכון״ עד שניר מחליף מרצה. המרצה לא מוסר מההרצאה.
export const adminMarkLecturerCancelled = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.operational_status !== "assigned" || !opp.assigned_lecturer_id) return fail("אפשר לסמן ביטול מרצה רק בהרצאה מתוכננת עם מרצה משובץ");
    const checks = rowsOf(await service.entities.AvailabilityCheck.filter(
      { opportunity_id: opp.id, lecturer_id: opp.assigned_lecturer_id }, { limit: 20 },
    ));
    const check = checks.find((c) => c.availability_request_status === "available");
    if (!check) return checks.some((c) => c.availability_request_status === "unavailable") ? { ok: true } : fail("לא נמצאה תשובת הזמינות של המרצה המשובץ");
    const note = [check.response_note, MARKED_CANCELLED].filter(Boolean).join(" · ");
    const res = await save("AvailabilityCheck", check.id, {
      availability_request_status: "unavailable", responded_at: new Date().toISOString(), response_note: note.slice(0, 1000),
    });
    return res.ok ? { ok: true } : res;
  });

// פתיחה מחדש של פנייה שנסגרה בטעות (בוטלה / לא יצאה לפועל / לא רלוונטי / לא התקיימה) — חוזרת למקום שבו הייתה.
// בקשות שנסגרו יחד עם הפנייה נפתחות שוב, והמרצה המשובץ (אם היה) חוזר להיות משובץ.
export const adminReopenInquiry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    let patch;
    if (opp.operational_status === "not_held") patch = { operational_status: "assigned", not_held_reason: null, loss_reason: null };
    else if (opp.operational_status === "cancelled") patch = { operational_status: opp.assigned_lecturer_id ? "assigned" : "coordinating", loss_reason: null };
    else if (opp.sales_status === "did_not_happen") patch = { sales_status: opp.call_completed_at ? "in_review" : "new", loss_reason: null };
    else return fail("הפנייה לא סגורה — אין מה לפתוח מחדש");
    if (opp.close_note) patch.close_note = null; // נשארת ביומן הפעילות
    // הסגירה סימנה את התשלומים ״לא נדרש״, והם חוזרים ל״ממתין לתשלום״. לא בהתנדבות ולא בהרצאה ללא חיוב. מה ששולם לא משתנה.
    if (patch.operational_status && opp.is_volunteer !== true) {
      if (opp.client_payment_status === "not_required" && opp.no_client_charge !== true) patch.client_payment_status = "pending";
      if (opp.assigned_lecturer_id && opp.lecturer_payment_status === "not_required") patch.lecturer_payment_status = "pending";
    }
    const res = await save("Opportunity", opp.id, patch);
    if (!res.ok) return res;
    // הרצאה מתוכננת שחזרה: הבקשה של המרצה המשובץ (שנסגרה עם הביטול) חוזרת להיות ״זמין״.
    if (patch.operational_status === "assigned") {
      const db = makeDb(service);
      const sys = (args) => saveRecord({ service, mode: "app", actor: { system: true }, ...args });
      const reopened = await service.entities.Opportunity.get(opp.id);
      await unfreezeChecks({ db, save: sys, opp: reopened }).catch(() => null);
      const mine = await db.find("AvailabilityCheck", { opportunity_id: opp.id, lecturer_id: opp.assigned_lecturer_id }, 20).catch(() => []);
      if (mine.some((c) => c.availability_request_status !== "cancelled")) {
        if (opp.operational_status === "cancelled") await sendReopenedNotice({ record: reopened, db, save: sys }).catch(() => null);
      } else {
        // הבקשה לא נפתחה (למשל מרצה שכבר לא פעיל): סימון ההקפאה יורד, כדי שהשיבוץ יופיע ״בסיכון״.
        for (const c of mine.filter((x) => (x.response_note || "").includes(FROZEN_MARK))) {
          const note = c.response_note.split(" · ").filter((p) => p !== FROZEN_MARK).join(" · ") || null;
          await sys({ entity: "AvailabilityCheck", id: c.id, data: { response_note: note } }).catch(() => null);
        }
      }
    }
    const after = await service.entities.Opportunity.get(opp.id);
    return { ok: true, stage: stageByStatus(stageOf(after)).num };
  });

// ביטול הסימון ״המרצה ביטל״ שניר עשה בטעות מהלוח — המרצה חוזר להיות משובץ ומאשר, והשיבוץ כבר לא בסיכון.
export const adminUnmarkLecturerCancelled = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.operational_status !== "assigned" || !opp.assigned_lecturer_id) return fail("אין בפנייה הרצאה מתוכננת עם מרצה משובץ");
    const checks = rowsOf(await service.entities.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: opp.assigned_lecturer_id }, { limit: 20 }));
    const check = checks.find((c) => c.availability_request_status === "unavailable" && (c.response_note || "").includes(MARKED_CANCELLED));
    if (!check) return fail("לא נמצא סימון ״המרצה ביטל״ שאפשר לבטל");
    const note = (check.response_note || "").split(" · ").filter((p) => p !== MARKED_CANCELLED).join(" · ") || null;
    const res = await save("AvailabilityCheck", check.id, { availability_request_status: "available", response_note: note, responded_at: new Date().toISOString() });
    return res.ok ? { ok: true } : res;
  });

// תגובת ניר למועד חלופי שהמרצה הציע:
// accept — המועד של הפנייה מתעדכן למועד שהוצע והמרצה מסומן זמין (ואפשר לשבץ אותו).
// counter — נשלחת למרצה בקשה חוזרת למועד חדש שניר מציע, והיא ממתינה לתשובתו.
export const adminAnswerAltDate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    checkId: z.string().min(1).max(64),
    decision: z.enum(["accept", "counter"]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const check = await service.entities.AvailabilityCheck.get(data.checkId);
    if (check.availability_request_status === "cancelled") return fail("הבקשה בוטלה");
    if (!check.alt_datetime) return fail("המרצה לא הציע מועד חלופי");
    const opp = await service.entities.Opportunity.get(check.opportunity_id);
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");

    if (data.decision === "accept") {
      const alt = check.alt_datetime.slice(0, 16);
      if (pastDateError(alt.slice(0, 10))) return fail("המועד שהמרצה הציע כבר עבר. אפשר להציע למרצה מועד נגדי");
      // מועד שהמרצה הציע במקום מועד שכבר נקבע — שינוי מועד שהמרצה ביקש.
      const o = await save("Opportunity", opp.id, { requested_date: alt.slice(0, 10), requested_time: alt.slice(11, 16) }, { dateChangeReason: "lecturer_asked" });
      if (!o.ok) return o;
      const res = await save("AvailabilityCheck", check.id, {
        availability_request_status: "available", proposed_datetime: `${alt}:00`, alt_datetime: null,
      });
      return res.ok ? { ok: true } : res;
    }
    if (!data.date || !data.time) return fail("יש לבחור תאריך ושעה למועד הנגדי");
    const slot = slotError(data.date, data.time);
    if (slot) return fail(slot);
    const res = await save("AvailabilityCheck", check.id, {
      availability_request_status: "pending", proposed_datetime: `${data.date}T${data.time}:00`, previous_answer: "unavailable",
      alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString(),
    });
    return res.ok ? { ok: true } : res;
  });

// שליחת המועד הנוכחי של הפנייה לאישור — למרצים שקיבלו בקשה עם מועד פתוח או למועד קודם.
// כל בקשה חוזרת להיות ״ממתינה לתשובה״ עם המועד הנוכחי (כמו מועד נגדי). רק ניר יוזם — לא אוטומטית.
export const adminResendDate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, checks } = await loadInquiry(service, data.id);
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");
    if (["cancelled", "not_held", "completed"].includes(opp.operational_status) || ["did_not_happen", "future_opportunity"].includes(opp.sales_status))
      return fail("הפנייה סגורה — אין למי לשלוח את המועד");
    const date = opp.requested_date || "";
    const time = opp.requested_time || "";
    if (!date || !time) return fail("יש לקבוע תאריך ושעה בפרטי ההזמנה לפני שליחת המועד לאישור");
    const STATUS = { available: "approved", unavailable: "declined", pending: "pending", cancelled: "cancelled" };
    const rows = checks.map((c) => ({
      check: c,
      status: STATUS[c.availability_request_status] || "pending",
      sendStatus: c.delivery_status,
      proposedDate: (c.proposed_datetime || "").slice(0, 10),
      proposedTime: (c.proposed_datetime || "").slice(11, 16),
      altDate: (c.alt_datetime || "").slice(0, 10),
    }));
    const targets = resendTargets(rows, date, time);
    if (!targets.length) return fail("אין מרצים שצריך לשלוח להם את המועד");
    const sent = [];
    const failed = [];
    for (const { check } of targets) {
      const res = await save("AvailabilityCheck", check.id, {
        availability_request_status: "pending", proposed_datetime: `${date}T${time}:00`,
        alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString(),
      });
      if (res.ok) sent.push(check.lecturer_id);
      else failed.push({ lecturerId: check.lecturer_id, message: Object.values(res.errors || {})[0] || "השליחה נכשלה" });
    }
    if (!sent.length) return fail(failed[0]?.message || "המועד לא נשלח");
    return { ok: true, sent: sent.length, failed };
  });

// לשאול שוב: מרצים שאמרו ״זמין״ לפני שיבוץ שבוטל אחר כך. הבקשה שלהם (שנסגרה בשיבוץ) נפתחת מחדש
// כממתינה לתשובה עם המועד הנוכחי — אצל המרצה היא חוזרת לראש הבקשות עם התווית ״חיפוש מחדש״. רק ניר יוזם.
export const reaskTargetsOf = (checks) => {
  const live = new Set(checks.filter((c) => c.availability_request_status !== "cancelled").map((c) => c.lecturer_id));
  return checks.filter((c) => c.availability_request_status === "cancelled" && c.previous_answer === "available" &&
    c.delivery_status !== "draft" && !live.has(c.lecturer_id));
};

export const adminReaskLecturers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");
    if (["cancelled", "not_held", "completed"].includes(opp.operational_status) || ["did_not_happen", "future_opportunity"].includes(opp.sales_status))
      return fail("הפנייה סגורה — כדי לשאול שוב, פתחו אותה מחדש");
    const date = opp.requested_date || "";
    const time = opp.requested_time || "";
    if (!date || !time) return fail("יש לקבוע תאריך ושעה לפני ששואלים שוב");
    // כולל בקשות שבוטלו — loadInquiry מחזיר רק פעילות.
    const checks = rowsOf(await service.entities.AvailabilityCheck.filter({ opportunity_id: opp.id }, { limit: 500 }));
    const targets = reaskTargetsOf(checks);
    if (!targets.length) return fail("אין מרצים לשאול שוב");
    const sent = [];
    const failed = [];
    for (const check of targets) {
      // פתיחה מחדש של בקשה שבוטלה — פעולת מערכת (מנהל אינו ״עונה״ כאן בשם המרצה).
      const res = await save("AvailabilityCheck", check.id, {
        availability_request_status: "pending", proposed_datetime: `${date}T${time}:00`,
        alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString(),
      }, { system: true });
      if (res.ok) sent.push(check.lecturer_id);
      else failed.push({ lecturerId: check.lecturer_id, message: Object.values(res.errors || {})[0] || "השליחה נכשלה" });
    }
    if (!sent.length) return fail(failed[0]?.message || "הבקשה לא נשלחה");
    return { ok: true, sent: sent.length, failed };
  });

// ביטול בקשת זמינות למרצה אחד בלבד — ההזדמנות ובקשות שאר המרצים לא משתנות. הבקשה נעלמת מתצוגת המרצה.
export const adminCancelInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ checkId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const check = await service.entities.AvailabilityCheck.get(data.checkId);
    if (check.availability_request_status === "cancelled") return { ok: true };
    const opp = await service.entities.Opportunity.get(check.opportunity_id);
    if (opp.assigned_lecturer_id === check.lecturer_id) return fail("המרצה כבר שובץ להרצאה — אי אפשר לבטל את הבקשה שלו מכאן");
    const res = await save("AvailabilityCheck", check.id, { availability_request_status: "cancelled" });
    return res.ok ? { ok: true } : res;
  });

// בדיקת איש הקשר בפנייה מהאתר שהפונה בה משויך ללקוח אחר:
// move — איש הקשר עובר לארגון של הפנייה (השיוך הקודם הופך להיסטורי) ומקושר לפנייה.
// keep — השיוך הקיים לא משתנה; הסימון יורד והפרטים שהוקלדו נשארים מוצגים בפנייה.
export const adminResolveContactReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), action: z.enum(["move", "keep"]) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (!opp.contact_review_needed) return { ok: true };
    const done = { contact_review_needed: false, contact_review_note: null };
    if (data.action === "keep") {
      const res = await save("Opportunity", opp.id, done);
      return res.ok ? { ok: true } : res;
    }
    const contact = await findContact(service, { email: opp.requester_email, phone: opp.requester_phone });
    if (!contact) return fail("לא נמצא איש קשר עם הפרטים שהפונה הזין");
    const currentLinks = rowsOf(await service.entities.ContactAccount.filter({ contact_id: contact.id, contact_account_status: "current" }, { limit: 10 }));
    if (!currentLinks.some((l) => l.account_id === opp.account_id)) {
      for (const l of currentLinks) {
        const res = await save("ContactAccount", l.id, { contact_account_status: "historical" });
        if (!res.ok) return res;
      }
      const old = await linkOf(service, contact.id, opp.account_id);
      const link = old
        ? await save("ContactAccount", old.id, { contact_account_status: "current" })
        : await save("ContactAccount", undefined, { contact_id: contact.id, account_id: opp.account_id, contact_account_status: "current" });
      if (!link.ok) return link;
    }
    const res = await save("Opportunity", opp.id, { ...done, requester_contact_id: contact.id });
    return res.ok ? { ok: true } : res;
  });

export const adminSendInquiryRequests = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    lecturerIds: z.array(z.string().min(1).max(64)).min(1).max(12),
    // ניר סימן במפורש «לשלוח בלי מחיר». תאריך, שעה ומיקום תמיד נדרשים.
    override: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, account, contact, checks } = await loadInquiry(service, data.id);
    const override = !!data.override;
    // מדיניות אחת, זהה לשכבת השמירה: שיחה תועדה, שלב לפני שיבוץ, כל הצ׳קליסט אושר (או חריגה מפורשת), מרצה נבחר.
    const valueIds = rowsOf(await service.entities.OpportunityValue.filter({ opportunity_id: opp.id }, { limit: 5 })).map((v) => v.value_id);
    const blockers = sendBlockersOf(opp, account, contact, { override, valueIds });
    if (blockers.length) return fail(blockers[0]);

    const proposed = opp.requested_date && opp.requested_time ? `${opp.requested_date}T${opp.requested_time}:00` : null;
    const sent = [];
    const failed = [];
    let alreadySent = 0;
    for (const lecturerId of [...new Set(data.lecturerIds)]) {
      const lecturer = await service.entities.Lecturer.get(lecturerId).catch(() => null);
      if (!lecturer) continue;
      const existing = checks.find((c) => c.lecturer_id === lecturerId);
      if (existing && existing.delivery_status !== "draft") { alreadySent += 1; continue; } // כבר נשלחה — בלי כפילות.
      const channel = lecturer.user_id ? "app" : "whatsapp";
      const res = existing
        ? await save("AvailabilityCheck", existing.id, { delivery_status: "sent", delivery_channel: channel }, { sendOverride: override })
        : await save("AvailabilityCheck", undefined, {
            opportunity_id: opp.id, lecturer_id: lecturerId, availability_request_status: "pending",
            delivery_status: "sent", delivery_channel: channel, proposed_datetime: proposed,
          }, { sendOverride: override });
      // checkId — לקישור ישיר לבקשה באזור המרצה.
      const who = { id: lecturer.id, name: lecturer.full_name, phone: lecturer.phone || "", inApp: !!lecturer.user_id, checkId: res.record?.id || existing?.id || null };
      if (res.ok) sent.push(who);
      else failed.push({ ...who, message: Object.values(res.errors || {})[0] || "השליחה נכשלה" });
    }
    // לא נוצרה אף בקשה ולא הייתה בקשה פעילה קודם — הפנייה לא משתנה ולא מתקדמת.
    if (!sent.length && !alreadySent) return fail(failed[0]?.message || "לא נוצרה אף בקשת זמינות — הפנייה לא אושרה");

    // שליחה מפורשת של המנהל = אישור ההזמנה ותחילת בדיקת הזמינות, בלי פעולת שלב נוספת.
    // פנייה שכבר ממתינה לשיבוץ ויש בה אישור זמינות — נשארת שם גם כשפונים למרצה נוסף.
    const hasApproval = checks.some((c) => c.availability_request_status === "available" && c.delivery_status !== "draft" && c.proposed_datetime);
    const stage = opp.operational_status === "availability_received" && hasApproval ? "availability_received" : "coordinating";
    if (opp.sales_status !== "approved" || opp.operational_status !== stage) {
      const res = await save("Opportunity", opp.id, { sales_status: "approved", operational_status: stage });
      if (!res.ok) return res;
    }
    return { ok: true, sent, failed };
  });

// תזכורת למרצה אחד שלא ענה על בקשת הזמינות — הודעה באזור המרצים של אותו מרצה בלבד.
// תזכורת חוזרת מחדשת את אותה הודעה (מוצגת שוב כלא נקראה) ולא יוצרת כפילות.
export const adminNudgeLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), lecturerId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, account, checks } = await loadInquiry(service, data.id);
    if (opp.assigned_lecturer_id || ["completed", "cancelled", "not_held"].includes(opp.operational_status) || opp.sales_status === "did_not_happen")
      return fail("השיבוץ בפנייה הזו כבר נסגר");
    const check = checks.find((c) => c.lecturer_id === data.lecturerId && c.availability_request_status === "pending" && !["draft", "failed"].includes(c.delivery_status));
    if (!check) return fail("למרצה הזה אין בקשת זמינות שממתינה לתשובה");
    const lecturer = await service.entities.Lecturer.get(data.lecturerId);
    if (!lecturer.user_id) return fail("למרצה אין משתמש באפליקציה, אפשר להזכיר בוואטסאפ");

    const date = (opp.confirmed_datetime || opp.requested_date || "").slice(0, 10);
    const pretty = date ? date.split("-").reverse().join("/") : "";
    const org = account?.account_name || "";
    const title = "תזכורת מניר";
    const message = `ניר מחכה לתשובתך על בקשת הזמינות${org ? ` להרצאה ב${org}` : ""}${pretty ? ` בתאריך ${pretty}` : ""}. אפשר לענות עכשיו באזור המרצים.`;
    const existing = rowsOf(await service.entities.LecturerNotification.filter(
      { lecturer_id: data.lecturerId, opportunity_id: opp.id, kind: "availability_nudge" }, { limit: 1 },
    ))[0];
    // לא מציפים: תזכורת חוזרת לאותו מרצה באותה פנייה רק אחרי כמה שעות.
    if (existing) {
      const last = existing.updated_date || existing.created_date;
      const ageH = last ? (Date.now() - new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(last) ? last : `${last}Z`).getTime()) / 3600000 : 99;
      if (ageH < NUDGE_COOLDOWN_HOURS) {
        const h = Math.max(1, Math.round(ageH));
        return fail(`כבר נשלחה תזכורת ל${lecturer.full_name || "מרצה"} לפני ${h === 1 ? "כשעה" : `${h} שעות`}. אפשר שוב בעוד כמה שעות`);
      }
    }
    const res = existing
      ? await save("LecturerNotification", existing.id, { title, message, read_at: null })
      : await save("LecturerNotification", undefined, { lecturer_id: data.lecturerId, opportunity_id: opp.id, kind: "availability_nudge", title, message });
    return res.ok ? { ok: true, name: lecturer.full_name || "מרצה" } : res;
  });