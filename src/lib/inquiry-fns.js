// פונקציות שרת לעמוד הפנייה: שמירת פרטים, מעבר שלב ושליחת בקשות זמינות — הכל דרך שכבת השמירה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { formFromRecord, missingOf, opportunityPatchOf, FIELD_KEYS, intakeRequiredOf, excludedOf, intakeErrorsOf, isIndividual, isFilled, validConfirmed, formatErrorsOf } from "@/lib/inquiry";
import { stageOf } from "@/lib/views.server";
import { stageByStatus } from "@/lib/stages";
import { sendBlockersOf } from "@/lib/availability-rule";
import { findContact, currentAccountOf, linkOf } from "@/lib/client-match.server";
import { NUDGE_AFTER_MS, NUDGE_KIND } from "@/lib/nudge";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const canon = (v) => JSON.stringify(v ?? null);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  const save = (entity, id, data) => saveRecord({ service, entity, id, data, actor });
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
const ids = z.array(z.string().min(1).max(64)).max(3);
const formSchema = z.object({
  customerType: z.enum(["", "individual", "organization"]), valueIds: ids, preferredIds: ids,
  orgName: text(200), contactName: text(120), phone: text(40), email: text(160), topic: text(300),
  format: z.enum(["", "physical", "virtual"]), date: text(10), time: text(5), location: text(300),
  participants: text(60), audience: text(2000), fee: text(12), clientNotes: text(4000), notes: text(8000),
  confirmed: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length),
});

export const adminSaveInquiry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), form: formSchema }))
  .handler(async ({ data, context }) => {
    const f = data.form;
    const format = formatErrorsOf(f);
    if (Object.keys(format).length) return { ok: false, errors: format };
    const { service, save } = adminCtx(context);
    const { opp, account, contact } = await loadInquiry(service, data.id);
    // שדה חובה של מסלול הקליטה אינו מתרוקן בעריכה.
    // (רק שדה שהיה מלא — פנייה ישנה שחסר בה פרט עדיין נשמרת.)
    const before = formFromRecord(opp, account, contact);
    const required = Object.fromEntries(Object.entries(intakeErrorsOf(f, intakeRequiredOf(opp)))
      .filter(([k]) => isFilled(before, k) || (k === "phone" && isFilled(before, "email"))));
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
    const links = rowsOf(await service.entities.OpportunityValue.filter({ opportunity_id: opp.id }, { limit: 50 }));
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

    // אישור (V) נשמר רק כשהערך לא השתנה — ערך חדש טרם סוכם עם הלקוח וחוזר ל״לבירור״.
    const beforeForm = formFromRecord(opp, account, contact);
    const same = (a, b) => String(a ?? "") === String(b ?? "");
    const confirmedNow = validConfirmed(f, f.confirmed).filter((k) => !isFilled(beforeForm, k) || same(beforeForm[k], f[k]));
    const next = { ...opportunityPatchOf(f, confirmedNow), requester_contact_id: contactId };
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
    const res = await save("Opportunity", opp.id, changes);
    return res.ok ? { ok: true } : res;
  });

// שלבי הפנייה: 1 חדשה · 2 בירור ומחיר · 3 ממתינה לתשובות · 4 ממתינה לשיבוץ · 5 מתוכננת · 6 התקיימה.
// חזרה לשלב שלפני השיבוץ משחררת את המרצה המשובץ; בקשות הזמינות ושאר הפרטים נשמרים.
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
    const { opp, sent, complete } = await loadInquiry(service, data.id);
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
      patch.call_completed_at = new Date().toISOString();
      stage = complete && sent.length ? 3 : 2;
    } else if (stage > current && stage > 3) {
      return fail("ההתקדמות לשיבוץ נעשית מאזור השיבוץ, לפי תשובות המרצים");
    }
    if (stage <= 4 && opp.assigned_lecturer_id) patch.assigned_lecturer_id = null;
    // המעבר מפנייה חדשה לבירור ומחיר נפתח רק אחרי שסומן שהשיחה עם הלקוח התקיימה.
    if (stage >= 2 && opp.sales_status === "new" && !opp.call_completed_at && !patch.call_completed_at) {
      return fail("המעבר לבירור ומחיר נפתח אחרי סימון «השיחה התקיימה»");
    }
    // התקדמות לשלב 3 = ממתינה לתשובות מרצים, גם אם חלק מהמרצים כבר השיבו.
    if (stage === 3 && current < 3) {
      if (!complete) return fail("כדי לעבור להמתנה לתשובות יש לאשר את כל פרטי ההזמנה");
      if (!sent.length) return fail("עדיין לא נשלחו בקשות זמינות למרצים");
    }
    Object.assign(patch, STAGE_PATCH[stage]);
    const res = await save("Opportunity", opp.id, patch);
    return res.ok ? { ok: true, stage } : res;
  });

// ביטול הרצאה בכל שלב. הזמנה שאושרה → בוטלה; שעוד לא אושרה → לא יצאה לפועל.
// בקשות הזמינות הפתוחות נסגרות וכל מי שהוזמן מקבל עדכון באפליקציה (בשכבת האוטומציה).
export const adminCancelLecture = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    loss_reason: z.enum(["ordered_internally", "stopped_responding", "budget", "mismatch", "alternative_content", "bureaucracy", "internal_gap_restart"]),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.operational_status === "cancelled" || opp.sales_status === "did_not_happen") return fail("ההרצאה כבר בוטלה");
    if (opp.operational_status === "completed") return fail("ההרצאה כבר התקיימה — אי אפשר לבטל אותה");
    const patch = opp.sales_status === "approved"
      ? { operational_status: "cancelled", loss_reason: data.loss_reason }
      : { sales_status: "did_not_happen", operational_status: "not_started", loss_reason: data.loss_reason };
    const res = await save("Opportunity", opp.id, patch);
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
      const o = await save("Opportunity", opp.id, { requested_date: alt.slice(0, 10), requested_time: alt.slice(11, 16) });
      if (!o.ok) return o;
      const res = await save("AvailabilityCheck", check.id, {
        availability_request_status: "available", proposed_datetime: `${alt}:00`, alt_datetime: null,
      });
      return res.ok ? { ok: true } : res;
    }
    if (!data.date || !data.time) return fail("יש לבחור תאריך ושעה למועד הנגדי");
    const res = await save("AvailabilityCheck", check.id, {
      availability_request_status: "pending", proposed_datetime: `${data.date}T${data.time}:00`,
      alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString(),
    });
    return res.ok ? { ok: true } : res;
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
  .validator(z.object({ id: z.string().min(1).max(64), lecturerIds: z.array(z.string().min(1).max(64)).min(1).max(12) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, account, contact, checks } = await loadInquiry(service, data.id);
    // מדיניות אחת, זהה לשכבת השמירה: שיחה תועדה, שלב לפני שיבוץ, כל הצ׳קליסט אושר, מרצה נבחר.
    const blockers = sendBlockersOf(opp, account, contact);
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
        ? await save("AvailabilityCheck", existing.id, { delivery_status: "sent", delivery_channel: channel })
        : await save("AvailabilityCheck", undefined, {
            opportunity_id: opp.id, lecturer_id: lecturerId, availability_request_status: "pending",
            delivery_status: "sent", delivery_channel: channel, proposed_datetime: proposed,
          });
      const who = { id: lecturer.id, name: lecturer.full_name, phone: lecturer.phone || "", inApp: !!lecturer.user_id };
      if (res.ok) sent.push(who);
      else failed.push({ ...who, message: Object.values(res.errors || {})[0] || "השליחה נכשלה" });
    }
    // לא נוצרה אף בקשה ולא הייתה בקשה פעילה קודם — הפנייה לא משתנה ולא מתקדמת.
    if (!sent.length && !alreadySent) return fail(failed[0]?.message || "לא נוצרה אף בקשת זמינות — הפנייה לא אושרה");

    // שליחה מפורשת של המנהל = אישור ההזמנה ותחילת בדיקת הזמינות, בלי פעולת שלב נוספת.
    if (opp.sales_status !== "approved" || opp.operational_status !== "coordinating") {
      const res = await save("Opportunity", opp.id, { sales_status: "approved", operational_status: "coordinating" });
      if (!res.ok) return res;
    }
    return { ok: true, sent, failed };
  });

// תזכורת למרצים שלא ענו 24 שעות. נשמרת כהודעה שהמרצה רואה בפניות אליו, ונדנוד חוזר מציג אותה שוב.
export const adminNudgeLecturers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), lecturerIds: z.array(z.string().min(1).max(64)).min(1).max(12) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const { opp, account, checks } = await loadInquiry(service, data.id);
    if (["completed", "cancelled", "not_held"].includes(opp.operational_status) || opp.sales_status === "did_not_happen")
      return fail("הפנייה כבר נסגרה");
    const date = (opp.confirmed_datetime || opp.requested_date || "").slice(0, 10);
    const pretty = date ? date.split("-").reverse().join("/") : "";
    const org = account?.account_name || "";
    const text = {
      title: "תזכורת מניר",
      message: `ניר מחכה לתשובתך על בקשת הזמינות${org ? ` להרצאה ב${org}` : ""}${pretty ? ` בתאריך ${pretty}` : ""}. אפשר לענות עכשיו באזור המרצים.`,
    };
    const nudged = [];
    const failed = [];
    for (const lecturerId of [...new Set(data.lecturerIds)]) {
      const check = checks.find((c) => c.lecturer_id === lecturerId && c.availability_request_status === "pending" && c.delivery_status !== "draft" && c.delivery_status !== "failed");
      const sentAt = Date.parse(check?.sent_at || "");
      if (!check || !Number.isFinite(sentAt) || Date.now() - sentAt < NUDGE_AFTER_MS) {
        failed.push({ lecturerId, message: "אפשר לנדנד רק אחרי 24 שעות בלי תשובה" });
        continue;
      }
      const lecturer = await service.entities.Lecturer.get(lecturerId).catch(() => null);
      const existing = rowsOf(await service.entities.LecturerNotification.filter(
        { lecturer_id: lecturerId, opportunity_id: opp.id, kind: NUDGE_KIND },
        { limit: 1 },
      ));
      if (existing[0]) await deleteRecord({ service, entity: "LecturerNotification", id: existing[0].id });
      const res = await save("LecturerNotification", undefined, { lecturer_id: lecturerId, opportunity_id: opp.id, kind: NUDGE_KIND, ...text });
      const who = { id: lecturerId, name: lecturer?.full_name || "מרצה", inApp: !!lecturer?.user_id };
      if (res.ok) nudged.push(who);
      else failed.push({ ...who, message: Object.values(res.errors || {})[0] || "הנדנוד לא נשמר" });
    }
    if (!nudged.length) return fail(failed[0]?.message || "לא נשלחה תזכורת");
    return { ok: true, nudged, failed };
  });