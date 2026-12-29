// עריכת טלפון או אימייל של לקוח (מהטבלה או מהכרטיס): אצל איש הקשר, ואם אין — בפרטי הלקוח עצמו.
// הפניות מציגות את פרטי איש הקשר, ולכן מתעדכנות איתו. אצל לקוח פרטי אותו פרט שמור גם בכרטיס, ולכן נשמר בשניהם.
import { adminSaveRecord } from "@/lib/data-fns";

const save = (entity, id, data) => adminSaveRecord({ data: { entity, id, data } });

// מחזיר { ok, errors } או { ok, contact, account } — הרשומות שהשתנו.
export async function saveClientContact({ account, contact, patch, primary = true }) {
  if (!contact) {
    const res = await save("Account", account.id, patch);
    return res.ok ? { ok: true, account: res.record } : res;
  }
  const res = await save("Contact", contact.id, patch);
  if (!res.ok || !primary || account.customer_type !== "individual") return res.ok ? { ok: true, contact: res.record } : res;
  const own = await save("Account", account.id, patch);
  return { ok: true, contact: res.record, account: own.ok ? own.record : undefined };
}
