// יצירת פנייה מהטופס הציבורי — לקוח, איש קשר והזדמנות, דרך שכבת האכיפה כמשתמש מערכת.
import { releaseMondaySync, saveRecord } from "@/lib/schema/writer.server";
import { FORMAT_BY_LABEL } from "@/lib/inquiry";
import { MAPS_TO_BY_ID, DEFAULT_FORM, MAX_LECTURERS, MAX_VALUES, lecturerIdsOf, isAddressField, placeKey, CHOOSE_TOGETHER, activeFields, PRIVATE_CUSTOMER, isPrivateChoice, isFieldRequired, VIRTUAL_FORMAT, normalizeFields, upgradeFormFields } from "@/lib/contact-form-defaults";
import { dateError, timeError } from "@/lib/schema/fields";
import { pastDateError, lectureTimeError } from "@/lib/schedule-rules";
import { attendeesRangeOfText } from "@/lib/schema/enums";
import { KEY_BY_TARGET } from "@/lib/inquiry";
import { parsePickedPlace } from "@/lib/places.server";
import { findIndividualAccount, findOrgAccount, findContact, currentAccountOf, linkOf } from "@/lib/client-match.server";
import { createRollback } from "@/lib/intake-rollback.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export async function loadFormConfig(service) {
  const [row] = rowsOf(await service.entities.ContactFormConfig.list("-updated_date", 1));
  const config = row ? { ...DEFAULT_FORM, ...row, fields: row.fields?.length ? upgradeFormFields(row.fields, DEFAULT_FORM.fields) : DEFAULT_FORM.fields } : DEFAULT_FORM;
  return { ...config, fields: normalizeFields(config.fields) };
}

// מרצים שאפשר לבקש — רק מרצים פעילים.
export async function loadFormLecturers(service) {
  const rows = rowsOf(await service.entities.Lecturer.filter(
    { lecturer_stage: "active" },
    { sort: "full_name", limit: 500 }
  ));
  return rows.filter((l) => l.full_name?.trim()).map((l) => ({ id: l.id, name: l.full_name.trim() }));
}

// ערכים ונושאים שמשויכים למרצה אחד לפחות ולא הוסתרו בהגדרות.
export async function loadFormValues(service) {
  const [values, links] = await Promise.all([
    service.entities.Value.list({ sort: "value_name", limit: 500 }),
    service.entities.LecturerTopic.filter({ is_active: true }, { limit: 2000 }),
  ]);
  const used = new Set(rowsOf(links).map((l) => l.value_id));
  return rowsOf(values).filter((v) => used.has(v.id) && !v.is_hidden && v.value_name?.trim()).map((v) => ({ id: v.id, name: v.value_name.trim() }));
}

const FRIENDLY = "לא הצלחנו לשמור את הפנייה, נסו שוב או צרו קשר בטלפון";

// הפונה רואה הודעה כללית, אבל הסיבה האמיתית נרשמת ביומן השרת (שם הישות והשדות שנכשלו, בלי תוכן אישי)
// כדי שאפשר יהיה לדעת למה שמירה נכשלה.
export function formFailure(entity, res) {
  const fields = res?.errors ? Object.entries(res.errors).map(([k, v]) => `${k}: ${v}`) : [];
  console.error(`[contact-form] save failed: ${entity}`, fields.join(" | ") || res?.error || "");
  return { ok: false, errors: { _form: FRIENDLY } };
}

// אם שלב כלשהו נכשל — כל מה שנוצר בשליחה הזו נמחק (כולל לקוח חדש), ומוחזרת שגיאת השליחה.
// הסנכרון עם Monday יוצא רק אחרי שכל הפנייה נשמרה. בכשל לא נשלח כלום, כדי שלא יישאר ב-Monday פריט בלי רשומה.
export async function createInquiry(service, allFields, answers, lecturers = [], values = []) {
  const { track, rollback } = createRollback(service);
  const mondayHold = [];
  try {
    const res = await buildInquiry(service, track, allFields, answers, lecturers, values, mondayHold);
    if (!res.ok) await rollback();
    else await releaseMondaySync(service, mondayHold);
    return res;
  } catch (err) {
    await rollback();
    throw err;
  }
}

const contactExists = async (service, id) => !!id && rowsOf(await service.entities.Contact.filter({ id }, { limit: 1 })).length > 0;

async function ensureIndividualContact(service, save, accountId, contactData, actor) {
  const account = await service.entities.Account.get(accountId);
  if (await contactExists(service, account.primary_contact_id)) return account.primary_contact_id;
  const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: accountId, contact_account_status: "current" }, { limit: 20 }));
  let id = null;
  for (const l of links) if (await contactExists(service, l.contact_id)) { id = l.contact_id; break; }
  if (!id) {
    const con = await save("Contact", contactData);
    if (!con.ok) return null;
    const link = await save("ContactAccount", { contact_id: con.record.id, account_id: accountId, contact_account_status: "current" });
    if (!link.ok) return null;
    id = con.record.id;
  }
  const fixed = await saveRecord({ service, entity: "Account", id: accountId, data: { primary_contact_id: id }, mode: "app", actor });
  if (!fixed.ok) console.error("[contact-form] could not set primary contact", Object.keys(fixed.errors || {}).join(","));
  return id;
}

async function buildInquiry(service, track, allFields, answers, lecturers, values, mondayHold = null) {
  const fields = activeFields(allFields, answers);
  const mapped = {};
  const notes = [];
  const preferred = [];
  const valueIds = [];
  // כל תשובה נשמרת לצד השאלה שממנה הגיעה — כדי שניר יראה את הטופס כפי שמולא.
  const formAnswers = [];
  const answered = (f, text) => { const row = `${f.label}\t${text}`; if (!formAnswers.includes(row)) formAnswers.push(row); };
  for (const f of fields) {
    if (f.type === "values") {
      const ids = lecturerIdsOf(answers[f.id]);
      valueIds.push(...ids.filter((id) => !valueIds.includes(id)));
      if (ids.length) answered(f, ids.map((id) => values.find((v) => v.id === id)?.name || id).join(" · "));
      continue;
    }
    if (f.type === "lecturer") {
      // העדפות הלקוח בלבד — ניר מאשר את הפנייה, שולח בקשות זמינות ומחליט על השיבוץ.
      const all = lecturerIdsOf(answers[f.id]);
      if (all.includes(CHOOSE_TOGETHER.id)) { answered(f, CHOOSE_TOGETHER.name); notes.push(`${f.label}: ${CHOOSE_TOGETHER.name} (מעוניינים לבחור מרצה יחד איתנו)`); continue; }
      const ids = all.filter((id) => !preferred.includes(id));
      preferred.push(...ids);
      if (ids.length) {
        const names = ids.map((id) => lecturers.find((l) => l.id === id)?.name || id).join(", ");
        answered(f, names);
        notes.push(`${f.label}: ${names}`);
      }
      continue;
    }
    const v = String(answers[f.id] ?? "").trim();
    if (!v) continue;
    answered(f, v);
    const target = f.maps_to || MAPS_TO_BY_ID[f.id];
    if (target && !(target in mapped)) mapped[target] = v;
    else notes.push(`${f.label}: ${v}`);
  }
  // כתובת שנבחרה מההצעות — נשמרת באופן מובנה (כתובת מלאה + קואורדינטות) לפתיחה במפות.
  const place = {};
  const addressField = fields.find((f) => isAddressField(f) && String(answers[placeKey(f.id)] || "").trim());
  const picked = addressField && parsePickedPlace(answers[placeKey(addressField.id)]);
  if (picked) {
    place.requested_location_place_id = picked.placeId;
    place.requested_location_lat = picked.lat;
    place.requested_location_lng = picked.lng;
  }
  const scheduleErrors = {};
  const dateMsg = mapped.requested_date && (dateError(mapped.requested_date) || pastDateError(mapped.requested_date));
  const timeMsg = mapped.requested_time && (timeError(mapped.requested_time) || lectureTimeError(mapped.requested_time));
  if (dateMsg) {
    const field = fields.find((f) => (f.maps_to || MAPS_TO_BY_ID[f.id]) === "requested_date");
    scheduleErrors[field?.id || "_form"] = dateMsg;
  }
  if (timeMsg) {
    const field = fields.find((f) => (f.maps_to || MAPS_TO_BY_ID[f.id]) === "requested_time");
    scheduleErrors[field?.id || "_form"] = timeMsg;
  }
  if (Object.keys(scheduleErrors).length) return { ok: false, errors: scheduleErrors };

  const actor = { system: true, isAdmin: true };
  const save = async (entity, data) => track(entity, await saveRecord({ service, entity, data, mode: "app", actor, mondayHold }));
  const name = mapped.full_name || mapped.org_name || "פונה מהאתר";
  const contactData = { full_name: name, email: mapped.email, phone: mapped.phone, contact_status: "active" };

  // הבחירה ״לקוח פרטי״ / ״ארגון / חברה״ קובעת את סוג הלקוח. טופס ישן בלי הבחירה — לפי שם הארגון.
  const isOrg = mapped.customer_type ? !isPrivateChoice(mapped.customer_type) && !!mapped.org_name : !!mapped.org_name;
  const customerType = isOrg ? "organization" : "individual";
  const intakeRequired = [...new Set(fields.filter(isFieldRequired)
    .map((f) => KEY_BY_TARGET[f.maps_to || MAPS_TO_BY_ID[f.id]]).filter(Boolean)
    .filter((k) => !(k === "orgName" && !isOrg)))];

  // לקוח שכבר קיים (לפי שם ארגון / אימייל / טלפון) משמש שוב — לא נוצר כרטיס כפול.
  // בארגון יכולים להיות כמה אנשי קשר: כל פנייה מקושרת לאדם ששלח אותה.
  let accountId, contactId = null, review = null;
  if (isOrg) {
    const existingAcc = await findOrgAccount(service, mapped.org_name);
    if (existingAcc) accountId = existingAcc.id;
    else {
      const acc = await save("Account", { account_name: mapped.org_name, customer_type: "organization" });
      if (!acc.ok) return formFailure("Account", acc);
      accountId = acc.record.id;
    }
    const existingCon = await findContact(service, mapped);
    const current = existingCon && (await currentAccountOf(service, existingCon.id));
    if (current && current.id !== accountId) {
      // הפונה משויך כרגע לארגון אחר — השיוך הקיים לא משתנה עד שניר יבדוק.
      review = `איש הקשר ${existingCon.full_name || ""} משויך כרגע ל: ${current.account_name || "לקוח אחר"}`.replace(/\s+/g, " ");
    } else if (current) {
      contactId = existingCon.id;
    } else {
      let id = existingCon?.id;
      if (!id) {
        const con = await save("Contact", contactData);
        if (!con.ok) return formFailure("Contact", con);
        id = con.record.id;
      }
      const old = existingCon && (await linkOf(service, id, accountId));
      const link = old
        ? await saveRecord({ service, entity: "ContactAccount", id: old.id, data: { contact_account_status: "current" }, mode: "app", actor, mondayHold })
        : await save("ContactAccount", { contact_id: id, account_id: accountId, contact_account_status: "current" });
      if (link.ok) contactId = id;
      else review = "השיוך של איש הקשר לארגון לא נשמר — יש לבדוק את איש הקשר";
    }
  } else {
    // לקוח פרטי — איש הקשר נוצר אוטומטית מתוך הלקוח.
    const existingAcc = await findIndividualAccount(service, mapped);
    if (existingAcc) accountId = existingAcc.id;
    else {
      const acc = await save("Account", { account_name: name, customer_type: "individual", email: mapped.email, phone: mapped.phone });
      if (!acc.ok) return formFailure("Account", acc);
      accountId = acc.record.id;
    }
    // לקוח פרטי קיים: איש הקשר הראשי שלו. אם הוא נמחק או חסר — איש קשר עכשווי אחר של הלקוח,
    // ואם אין — נוצר איש קשר מפרטי הטופס, משויך ללקוח ונקבע כראשי. כך פנייה חוזרת תמיד נשמרת.
    if (existingAcc) contactId = await ensureIndividualContact(service, save, accountId, contactData, actor);
    else contactId = (await service.entities.Account.get(accountId)).primary_contact_id || null;
    if (!contactId) review = "ללקוח אין איש קשר מקושר — יש לבדוק את פרטי הפונה";
  }

  const oppData = {
    account_id: accountId,
    requester_contact_id: contactId,
    requester_name: mapped.full_name,
    requester_email: mapped.email,
    requester_phone: mapped.phone,
    contact_review_needed: review ? true : undefined,
    contact_review_note: review || undefined,
    // שם הפנייה — תמיד שם הארגון (בלקוח פרטי: שם הפונה). הנושא נשמר בנפרד ב-requested_topic.
    opportunity_title: (isOrg ? mapped.org_name : "") || name,
    requested_topic: mapped.requested_topic,
    requested_date: mapped.requested_date,
    requested_time: mapped.requested_time,
    requested_location: mapped.lecture_format === VIRTUAL_FORMAT ? VIRTUAL_FORMAT : mapped.requested_location,
    ...place,
    audience_description: mapped.audience_description,
    lecture_format: FORMAT_BY_LABEL[mapped.lecture_format] || undefined,
    // מספר — נשמר כמספר והטווח מחושב ממנו. אפשרות של טווח ("50–99") — נשמרת כטקסט, והטווח נקבע לפיה (הוא שעובר ל-Monday).
    ...(/^\d+$/.test(mapped.attendees_text || "")
      ? { estimated_attendees: Number(mapped.attendees_text) }
      : { attendees_text: mapped.attendees_text, attendees_range: attendeesRangeOfText(mapped.attendees_text) || undefined }),
    client_notes: mapped.client_notes,
    requested_lecturer_id: preferred[0],
    preferred_lecturer_ids: preferred.slice(0, MAX_LECTURERS),
    allow_alternatives: preferred.length ? true : undefined,
    inquiry_source: "website",
    lead_source: "restart_website",
    internal_notes: notes.length ? `מטופס האתר:\n${notes.join("\n")}` : null,
    intake_required_fields: [...new Set(["customerType", ...intakeRequired])],
    form_answers: formAnswers,
  };
  // הטופס הציבורי אינו מאשר פרטים בשם מנהל התפעול — כל אישור (V) נעשה בידי המנהל בתיק הפנייה.
  oppData.confirmed_fields = [];
  const opp = await save("Opportunity", oppData);
  if (!opp.ok) return formFailure("Opportunity", opp);
  // בקשות זמינות אינן נשלחות מהטופס הציבורי. המרצים שהלקוח ביקש נשמרים כהעדפה בלבד,
  // והמנהל שולח בקשות בפעולה מפורשת אחרי שיחה, השלמת הצ׳קליסט ובחירת מרצים.
  // הערכים שנבחרו נשמרים כקישורים לפנייה ומוצגים בנושא שלה בלוח הניהול.
  for (const value_id of valueIds.slice(0, MAX_VALUES)) {
    if (!values.some((v) => v.id === value_id)) continue;
    const link = await save("OpportunityValue", { opportunity_id: opp.record.id, value_id });
    if (!link.ok) return formFailure("OpportunityValue", link);
  }
  return { ok: true, inquiryNumber: opp.record?.inquiry_number || null };
}