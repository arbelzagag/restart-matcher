// אנשי קשר של פנייה: איש קשר ראשי אחד (requester_contact_id) ואנשי קשר נוספים של אותו לקוח (ContactAccount עכשווי).
// בלי ישות חדשה: התפקיד נשמר בשדה department של איש הקשר. כל שינוי נרשם ביומן הפעילות.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findContact, currentAccountOf, linkOf } from "@/lib/client-match.server";
import { nowIL } from "@/lib/il-time";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const idSchema = z.string().min(1).max(64);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });

function ctx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  return { service, actor, save: (entity, id, data) => saveRecord({ service, entity, id, data, actor }) };
}

const viewOf = (c, primaryId) => ({ id: c.id, name: c.full_name || "", role: c.department || "", phone: c.phone || "", email: c.email || "", primary: c.id === primaryId });

async function contactsOf(service, opp) {
  const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: opp.account_id, contact_account_status: "current" }, { limit: 50 }));
  const ids = [...new Set([opp.requester_contact_id, ...links.map((l) => l.contact_id)].filter(Boolean))];
  const contacts = ids.length ? rowsOf(await service.entities.Contact.filter({ id: { $in: ids } }, { limit: 50 })) : [];
  return contacts.map((c) => viewOf(c, opp.requester_contact_id)).sort((a, b) => Number(b.primary) - Number(a.primary));
}

async function logEvent(service, user, opportunityId, text) {
  try {
    await service.entities.InquiryLog.create({ opportunity_id: opportunityId, kind: "field", text, actor_id: user.id, actor_name: user.full_name || user.email || "", event_at: nowIL() });
  } catch (e) {
    console.error("inquiry log failed", e?.message);
  }
}

export const adminListContacts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema }))
  .handler(async ({ data, context }) => {
    const { service } = ctx(context);
    const opp = await service.entities.Opportunity.get(data.opportunityId);
    return { contacts: await contactsOf(service, opp) };
  });

export const adminAddContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: idSchema,
    name: z.string().trim().min(1, "שם נדרש").max(120),
    role: z.string().trim().max(80).optional().default(""),
    phone: z.string().trim().max(40).optional().default(""),
    email: z.string().trim().max(120).optional().default(""),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const opp = await service.entities.Opportunity.get(data.opportunityId);
    if (!opp.account_id) return fail("לפנייה הזו אין לקוח");
    if (!data.phone && !data.email) return fail("נדרש טלפון או אימייל");
    const base = { full_name: data.name, phone: data.phone || null, email: data.email || null, department: data.role || null };
    const existing = await findContact(service, { email: data.email, phone: data.phone });
    let id = existing?.id;
    if (existing) {
      const current = await currentAccountOf(service, existing.id);
      if (current?.id === opp.account_id) return fail("איש הקשר הזה כבר קיים אצל הלקוח");
      if (current) return fail("איש הקשר הזה משויך כרגע ללקוח אחר");
    } else {
      const res = await save("Contact", undefined, { ...base, contact_status: "active" });
      if (!res.ok) return res;
      id = res.record.id;
    }
    const old = existing && (await linkOf(service, id, opp.account_id));
    const link = old
      ? await save("ContactAccount", old.id, { contact_account_status: "current" })
      : await save("ContactAccount", undefined, { contact_id: id, account_id: opp.account_id, contact_account_status: "current" });
    if (!link.ok) return link;
    await logEvent(service, context.user, opp.id, `נוסף איש קשר: ${data.name}${data.role ? ` (${data.role})` : ""}`);
    return { ok: true, contacts: await contactsOf(service, opp) };
  });

export const adminSetPrimaryContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema, contactId: idSchema }))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const opp = await service.entities.Opportunity.get(data.opportunityId);
    const list = await contactsOf(service, opp);
    const next = list.find((c) => c.id === data.contactId);
    if (!next) return fail("איש הקשר לא נמצא אצל הלקוח");
    const prev = list.find((c) => c.primary);
    const res = await saveRecord({
      service, entity: "Opportunity", id: opp.id, actor: { userId: context.user.id, isAdmin: true, noLog: true },
      data: { requester_contact_id: next.id, requester_name: next.name, requester_phone: next.phone || null, requester_email: next.email || null },
    });
    if (!res.ok) return res;
    await logEvent(service, context.user, opp.id, `איש הקשר הראשי הוחלף: ${prev?.name || "ריק"} ← ${next.name}`);
    return { ok: true, contacts: await contactsOf(service, { ...opp, requester_contact_id: next.id }) };
  });

export const adminRemoveContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema, contactId: idSchema }))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const opp = await service.entities.Opportunity.get(data.opportunityId);
    if (opp.requester_contact_id === data.contactId) return fail("אי אפשר להסיר את איש הקשר הראשי. קודם בחרו אחר כראשי");
    const link = await linkOf(service, data.contactId, opp.account_id);
    if (!link) return fail("איש הקשר לא נמצא אצל הלקוח");
    const contact = await service.entities.Contact.get(data.contactId).catch(() => null);
    const res = await save("ContactAccount", link.id, { contact_account_status: "historical" });
    if (!res.ok) return res;
    await logEvent(service, context.user, opp.id, `הוסר איש קשר: ${contact?.full_name || ""}`.trim());
    return { ok: true, contacts: await contactsOf(service, opp) };
  });
