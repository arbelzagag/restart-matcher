// יצירת פנייה מהטופס הציבורי — לקוח, איש קשר והזדמנות, דרך שכבת האכיפה כמשתמש מערכת.
import { saveRecord } from "@/lib/schema/writer.server";
import { DEFAULT_FORM } from "@/lib/contact-form-defaults";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export async function loadFormConfig(service) {
  const [row] = rowsOf(await service.entities.ContactFormConfig.list("-updated_date", 1));
  return row ? { ...DEFAULT_FORM, ...row, fields: row.fields?.length ? row.fields : DEFAULT_FORM.fields } : DEFAULT_FORM;
}

// מרצים שאפשר לבקש — רק בשלבים שמותר לשבץ בהם (מוכן / מרצה / מרצה בכיר).
export async function loadFormLecturers(service) {
  const rows = rowsOf(await service.entities.Lecturer.filter(
    { lecturer_stage: { $in: ["ready", "lecturer", "senior_lecturer"] } },
    { sort: "full_name", limit: 500 }
  ));
  return rows.filter((l) => l.full_name?.trim()).map((l) => ({ id: l.id, name: l.full_name.trim() }));
}

const FRIENDLY = "לא הצלחנו לשמור את הפנייה. נסו שוב או צרו קשר בטלפון.";

export async function createInquiry(service, fields, answers, lecturers = []) {
  const mapped = {};
  const notes = [];
  for (const f of fields) {
    const v = String(answers[f.id] ?? "").trim();
    if (!v) continue;
    if (f.type === "lecturer") {
      // העדפת הלקוח בלבד — ניר מחליט על השיבוץ, וחלופות מותרות.
      if (!mapped.requested_lecturer_id) mapped.requested_lecturer_id = v;
      notes.push(`${f.label}: ${lecturers.find((l) => l.id === v)?.name || v}`);
      continue;
    }
    if (f.maps_to && !(f.maps_to in mapped)) mapped[f.maps_to] = v;
    else notes.push(`${f.label}: ${v}`);
  }
  if (mapped.requested_date && !/^\d{4}-\d{2}-\d{2}$/.test(mapped.requested_date)) { notes.push(`תאריך מבוקש: ${mapped.requested_date}`); delete mapped.requested_date; }
  if (mapped.requested_time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(mapped.requested_time)) { notes.push(`שעה מבוקשת: ${mapped.requested_time}`); delete mapped.requested_time; }

  const actor = { system: true, isAdmin: true };
  const save = (entity, data) => saveRecord({ service, entity, data, mode: "app", actor });
  const name = mapped.full_name || mapped.org_name || "פונה מהאתר";
  const contactData = { full_name: name, email: mapped.email, phone: mapped.phone, contact_status: "active" };

  let accountId, contactId;
  if (mapped.org_name) {
    const acc = await save("Account", { account_name: mapped.org_name, customer_type: "organization" });
    if (!acc.ok) return { ok: false, errors: { _form: FRIENDLY } };
    accountId = acc.record.id;
    const con = await save("Contact", contactData);
    if (!con.ok) return { ok: false, errors: { _form: FRIENDLY } };
    contactId = con.record.id;
    const link = await save("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "current" });
    if (!link.ok) contactId = null;
  } else {
    // לקוח פרטי — איש הקשר נוצר אוטומטית מתוך הלקוח.
    const acc = await save("Account", { account_name: name, customer_type: "individual", email: mapped.email, phone: mapped.phone });
    if (!acc.ok) return { ok: false, errors: { _form: FRIENDLY } };
    accountId = acc.record.id;
    contactId = (await service.entities.Account.get(accountId)).primary_contact_id || null;
  }

  const opp = await save("Opportunity", {
    account_id: accountId,
    requester_contact_id: contactId,
    opportunity_title: mapped.requested_topic || mapped.org_name || name,
    requested_topic: mapped.requested_topic,
    requested_date: mapped.requested_date,
    requested_time: mapped.requested_time,
    requested_location: mapped.requested_location,
    audience_description: mapped.audience_description,
    requested_lecturer_id: mapped.requested_lecturer_id,
    allow_alternatives: mapped.requested_lecturer_id ? true : undefined,
    inquiry_source: "website",
    lead_source: "restart_website",
    internal_notes: notes.length ? `מטופס האתר:\n${notes.join("\n")}` : null,
  });
  return opp.ok ? { ok: true } : { ok: false, errors: { _form: FRIENDLY } };
}