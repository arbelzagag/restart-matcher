// אנשי קשר של פנייה: איש קשר ראשי אחד (requester_contact_id) ואנשי קשר נוספים של אותו לקוח (ContactAccount עכשווי).
// אותן פעולות גם בכרטיס הלקוח (accountId במקום opportunityId): שם הראשי הוא primary_contact_id של הלקוח, ופניות קיימות לא משתנות.
// בלי ישות חדשה: התפקיד נשמר בשדה department של איש הקשר. שינוי מתוך פנייה נרשם ביומן הפעילות שלה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findContact, currentAccountOf, linkOf } from "@/lib/client-match.server";
import { boardOf } from "@/lib/board";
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

// scope — { opp } או { account }, עם accountId ומי שנחשב ראשי.
async function scopeOf(service, { opportunityId, accountId }) {
  if (opportunityId) {
    const opp = await service.entities.Opportunity.get(opportunityId);
    return { opp, accountId: opp.account_id, primaryId: opp.requester_contact_id };
  }
  const account = await service.entities.Account.get(accountId);
  return { account, accountId: account.id, primaryId: account.primary_contact_id };
}

async function contactsOf(service, { opp, accountId, primaryId }) {
  const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: accountId, contact_account_status: "current" }, { limit: 50 }));
  const linked = links.map((l) => l.contact_id);
  const ids = [...new Set([opp && primaryId, ...linked].filter(Boolean))];
  const contacts = ids.length ? rowsOf(await service.entities.Contact.filter({ id: { $in: ids } }, { limit: 50 })) : [];
  contacts.sort((a, b) => (a.created_date || "").localeCompare(b.created_date || ""));
  // בכרטיס הלקוח, אם לא סומן ראשי — הראשון שנוסף (כמו בטבלת הלקוחות).
  const main = opp || ids.includes(primaryId) ? primaryId : contacts[0]?.id;
  return contacts.map((c) => viewOf(c, main)).sort((a, b) => Number(b.primary) - Number(a.primary));
}

async function logEvent(service, user, opportunityId, text) {
  if (!opportunityId) return;
  try {
    await service.entities.InquiryLog.create({ opportunity_id: opportunityId, kind: "field", text, actor_id: user.id, actor_name: user.full_name || user.email || "", event_at: nowIL() });
  } catch (e) {
    console.error("inquiry log failed", e?.message);
  }
}

const refShape = { opportunityId: idSchema.optional(), accountId: idSchema.optional() };
const oneRef = (d) => !!d.opportunityId !== !!d.accountId;

export const adminListContacts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object(refShape).refine(oneRef))
  .handler(async ({ data, context }) => {
    const { service } = ctx(context);
    return { contacts: await contactsOf(service, await scopeOf(service, data)) };
  });

export const adminAddContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    ...refShape,
    name: z.string().trim().min(1, "שם נדרש").max(120),
    role: z.string().trim().max(80).optional().default(""),
    phone: z.string().trim().max(40).optional().default(""),
    email: z.string().trim().max(120).optional().default(""),
  }).refine(oneRef))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const scope = await scopeOf(service, data);
    if (!scope.accountId) return fail("לפנייה הזו אין לקוח");
    if (!data.phone && !data.email) return fail("נדרש טלפון או אימייל");
    const base = { full_name: data.name, phone: data.phone || null, email: data.email || null, department: data.role || null };
    const existing = await findContact(service, { email: data.email, phone: data.phone });
    let id = existing?.id;
    if (existing) {
      const current = await currentAccountOf(service, existing.id);
      if (current?.id === scope.accountId) return fail("איש הקשר הזה כבר קיים אצל הלקוח");
      if (current) return fail("איש הקשר הזה משויך כרגע ללקוח אחר");
    } else {
      const res = await save("Contact", undefined, { ...base, contact_status: "active" });
      if (!res.ok) return res;
      id = res.record.id;
    }
    const old = existing && (await linkOf(service, id, scope.accountId));
    const link = old
      ? await save("ContactAccount", old.id, { contact_account_status: "current" })
      : await save("ContactAccount", undefined, { contact_id: id, account_id: scope.accountId, contact_account_status: "current" });
    if (!link.ok) return link;
    await logEvent(service, context.user, scope.opp?.id, `נוסף איש קשר: ${data.name}${data.role ? ` (${data.role})` : ""}`);
    return { ok: true, contacts: await contactsOf(service, scope) };
  });

export const adminSetPrimaryContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ...refShape, contactId: idSchema }).refine(oneRef))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const scope = await scopeOf(service, data);
    const { opp } = scope;
    const list = await contactsOf(service, scope);
    const next = list.find((c) => c.id === data.contactId);
    if (!next) return fail("איש הקשר לא נמצא אצל הלקוח");
    if (!opp) {
      const res = await save("Account", scope.accountId, { primary_contact_id: next.id });
      return res.ok ? { ok: true, contacts: await contactsOf(service, { ...scope, primaryId: next.id }) } : res;
    }
    const prev = list.find((c) => c.primary);
    const res = await saveRecord({
      service, entity: "Opportunity", id: opp.id, actor: { userId: context.user.id, isAdmin: true, noLog: true },
      data: { requester_contact_id: next.id, requester_name: next.name, requester_phone: next.phone || null, requester_email: next.email || null },
    });
    if (!res.ok) return res;
    await logEvent(service, context.user, opp.id, `איש הקשר הראשי הוחלף: ${prev?.name || "ריק"} ← ${next.name}`);
    return { ok: true, contacts: await contactsOf(service, { ...scope, primaryId: next.id }) };
  });

export const adminRemoveContact = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ...refShape, contactId: idSchema }).refine(oneRef))
  .handler(async ({ data, context }) => {
    const { service, save } = ctx(context);
    const scope = await scopeOf(service, data);
    const main = scope.opp ? scope.primaryId : (await contactsOf(service, scope)).find((c) => c.primary)?.id;
    if (main === data.contactId) return fail("אי אפשר להסיר את איש הקשר הראשי. קודם בחרו אחר כראשי");
    if (!scope.opp) {
      // מי שראשי בפנייה שבטיפול לא מוסר מכאן — הפנייה לא תישאר עם איש קשר שכבר לא שייך ללקוח.
      const used = rowsOf(await service.entities.Opportunity.filter({ account_id: scope.accountId, requester_contact_id: data.contactId }, { limit: 200 })).find((o) => boardOf(o).boardState === "open");
      if (used) return fail(`זה איש הקשר הראשי בפנייה ${used.inquiry_number || ""} שבטיפול. קודם בחרו בה איש קשר אחר`.replace("  ", " "));
    }
    const link = await linkOf(service, data.contactId, scope.accountId);
    if (!link) return fail("איש הקשר לא נמצא אצל הלקוח");
    const contact = await service.entities.Contact.get(data.contactId).catch(() => null);
    const res = await save("ContactAccount", link.id, { contact_account_status: "historical" });
    if (!res.ok) return res;
    await logEvent(service, context.user, scope.opp?.id, `הוסר איש קשר: ${contact?.full_name || ""}`.trim());
    return { ok: true, contacts: await contactsOf(service, scope) };
  });
