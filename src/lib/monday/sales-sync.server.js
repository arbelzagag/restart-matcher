// סנכרון דו־כיווני של הפניות עם בורד «מכירת הרצאות» במאנדי.
// מערכת → מאנדי: כל שמירה של פנייה (שינוי בשדה מסונכרן) מעדכנת את הפריט, את «סטטוס ליד» ואת הקבוצה.
// מאנדי → מערכת: webhook על כל שינוי בבורד, וכפתור «סנכרון עם מאנדי» בלוח הראשי. שינוי שלב ממאנדי עובר
// דרך אותם כללים של האדמין; שינוי שהמערכת לא מאפשרת לא נקלט, הפריט חוזר למצב שבמערכת ונכתב עליו עדכון שמסביר למה.
// הקישור בין פנייה לפריט הוא monday_item_id. שמירה שמקורה במאנדי (actor.monday) לא נדחפת חזרה — אין לולאה.
import { saveRecord } from "@/lib/schema/writer.server";
import { findOrgAccount } from "@/lib/client-match.server";
import { stuckEntry } from "@/lib/monday/stuck";
import { mismatchEntry } from "@/lib/monday/lecturer-mismatch";
import { SALES_BOARD_ID } from "@/lib/monday/boards";
import {
  getBoardMeta, listBoardItemsFull, getBoardItem, createBoardItem, updateBoardItem, moveItemToGroup, postItemUpdate, latestItemUpdate,
} from "@/lib/monday/client.server";
import {
  columnsFromOpportunity, stagePatchFor, itemStageLabel, fieldPatchFromItem, newInquiryFromItem, lossReasonFromItem,
  normName, importStageFor, lecturerMismatchOf, cellsOf, COL,
} from "@/lib/monday/sales-map";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const failText = (errors) => Object.values(errors || {})[0] || "השמירה נכשלה";
// מרווח בין כתיבות בסנכרון מלא — פיזור הקריאות ל-Base44 ול-Monday (מגבלת קריאות לדקה).
export const timing = { gapMs: 600 };
const pause = () => (timing.gapMs ? new Promise((r) => setTimeout(r, timing.gapMs)) : null);
const isMissingItem = (error) => /not found|does not exist|invalid item|item.*missing/i.test(error?.message || "");
export const MONDAY_ACTOR = { system: true, isAdmin: true, monday: true };

// מבנה הבורד נשמר לכמה דקות — לא שואלים את מאנדי עליו בכל שמירה.
let metaCache = null;
export const clearSalesMetaCache = () => { metaCache = null; };
async function boardMeta() {
  if (metaCache && metaCache.at > Date.now() - 5 * 60 * 1000) return metaCache.meta;
  const meta = await getBoardMeta(SALES_BOARD_ID);
  metaCache = { meta, at: Date.now() };
  return meta;
}

// שליפות עם זיכרון: בסנכרון מלא כל לקוח, איש קשר, מרצה וערך נשלפים פעם אחת בלבד,
// וקישורי הערכים של כל הפניות נשלפים בבת אחת — כדי לא לחרוג ממגבלת הקריאות של Base44.
export function makeLookup(service, { valueLinks = null } = {}) {
  const memo = new Map();
  const get = (entity, id) => {
    if (!id) return null;
    const key = `${entity}:${id}`;
    if (!memo.has(key)) memo.set(key, service.entities[entity].get(id).catch(() => null));
    return memo.get(key);
  };
  const linksOf = (oppId) => valueLinks
    ? valueLinks.get(oppId) || []
    : service.entities.OpportunityValue.filter({ opportunity_id: oppId }, { limit: 50 }).then(rowsOf).catch(() => []);
  return { get, linksOf };
}

async function preloadLookup(service) {
  const links = rowsOf(await service.entities.OpportunityValue.filter({}, { limit: 5000 }).catch(() => []));
  const valueLinks = new Map();
  for (const l of links) (valueLinks.get(l.opportunity_id) || valueLinks.set(l.opportunity_id, []).get(l.opportunity_id)).push(l);
  return makeLookup(service, { valueLinks });
}

async function relatedOf(lookup, opp) {
  const { get } = lookup;
  const [account, contact, lecturer, links] = await Promise.all([
    get("Account", opp.account_id),
    get("Contact", opp.requester_contact_id),
    get("Lecturer", opp.assigned_lecturer_id || opp.requested_lecturer_id),
    lookup.linksOf(opp.id),
  ]);
  const values = await Promise.all(links.map((l) => get("Value", l.value_id)));
  return {
    accountName: account?.account_name || "",
    contact: {
      name: contact?.full_name || opp.requester_name || "",
      email: contact?.email || opp.requester_email || "",
      phone: contact?.phone || opp.requester_phone || "",
    },
    lecturer: lecturer ? { name: lecturer.full_name, mondayItemId: lecturer.monday_item_id || null } : null,
    valueNames: values.map((v) => v?.value_name?.trim()).filter(Boolean),
  };
}

// פנייה אחת → פריט בבורד. בלי פריט מקושר (או שהפריט נמחק) נוצר פריט חדש והמזהה נשמר בפנייה.
// checkGroup: false — השלב לא השתנה, אין צורך לבדוק באיזו קבוצה הפריט נמצא.
// opp / lookup: כבר בידי הסנכרון המלא — לא נשלפים שוב.
export async function pushOpportunity(service, opportunityId, { item, checkGroup = true, opp: given, lookup = makeLookup(service) } = {}) {
  const opp = given || (await service.entities.Opportunity.get(opportunityId).catch(() => null));
  if (!opp) return { ok: false, message: "הפנייה לא נמצאה" };
  const meta = await boardMeta();
  const { name, values, groupId } = columnsFromOpportunity(opp, await relatedOf(lookup, opp), meta);
  if (opp.monday_item_id) {
    try {
      await updateBoardItem(SALES_BOARD_ID, opp.monday_item_id, { name, ...values }, { createLabels: true });
      const current = groupId && checkGroup ? item || (await getBoardItem(SALES_BOARD_ID, opp.monday_item_id)) : null;
      if (current && current.group?.id !== groupId) await moveItemToGroup(SALES_BOARD_ID, opp.monday_item_id, groupId);
      return { ok: true, action: "updated" };
    } catch (error) {
      if (!isMissingItem(error)) throw error;
    }
  }
  const itemId = await createBoardItem(SALES_BOARD_ID, name, values, { groupId, createLabels: true });
  const res = await saveRecord({ service, entity: "Opportunity", id: opp.id, mode: "import", data: { monday_item_id: itemId } });
  if (!res.ok) return { ok: false, message: failText(res.errors) };
  return { ok: true, action: "created", itemId };
}

// שינוי שלא נקלט: על הפריט נכתב למה (רק כשהשינוי עצמו הוא מעבר שלב, כדי לא להציף).
// הפריט לא מוחזר אוטומטית — החזרה גרמה למעגל עם האוטומציות בבורד (החזרה ← אוטומציה ← החזרה…) ששרף את מכסת הקריאות.
// הוא יתיישר בשמירה הבאה של הפנייה ב-Base44.
// אותה הערה לא נכתבת פעמיים ברצף (הבדיקה התקופתית רואה את אותו פריט שוב ושוב).
async function noteRejected(item, message, notify) {
  if (!notify) return;
  const body = `⚠️ השינוי לא עודכן במערכת: ${message}`;
  const last = await latestItemUpdate(item.id).catch(() => null);
  if (last && last.includes(message)) return;
  await postItemUpdate(SALES_BOARD_ID, item.id, body).catch(() => null);
}

// פריט אחד ממאנדי → הפנייה המקושרת. prefer "group" כשהפריט נגרר לקבוצה אחרת.
async function applyItem(service, opp, item, meta, { prefer = "status", dryRun = false, notify = false } = {}) {
  const stage = stagePatchFor(opp, itemStageLabel(item, meta, prefer));
  if (stage?.error) {
    if (!dryRun) await noteRejected(item, stage.error, notify);
    return { status: "rejected", message: stage.error };
  }
  const merged = { ...opp, ...(stage?.patch || {}) };
  const patch = { ...(stage?.patch || {}), ...fieldPatchFromItem(item, meta, merged) };
  if (stage?.patch?.operational_status === "cancelled" || stage?.patch?.sales_status === "did_not_happen") {
    const reason = lossReasonFromItem(item, meta);
    if (reason) patch.loss_reason = reason;
  }
  if (!Object.keys(patch).length) return { status: "unchanged" };
  if (dryRun) return { status: "updated" };
  const res = await saveRecord({ service, entity: "Opportunity", id: opp.id, data: patch, actor: MONDAY_ACTOR });
  if (!res.ok) {
    await noteRejected(item, failText(res.errors), notify);
    return { status: "rejected", message: failText(res.errors), errors: res.errors };
  }
  // שלב שהשתנה ממאנדי: «סטטוס ליד» והקבוצה מיושרים זה לזה (למשל אחרי גרירה לקבוצה).
  if (stage?.patch) await pushOpportunity(service, opp.id).catch(() => null);
  return { status: "updated" };
}

// פריט חדש במאנדי → פנייה חדשה: לקוח (ארגון) קיים לפי שם, או לקוח חדש.
async function createFromItem(service, item, meta, prefer) {
  const start = importStageFor(itemStageLabel(item, meta, prefer));
  if (start.skip) return { ok: false, skipped: true, message: start.skip };
  const fresh = newInquiryFromItem(item, meta);
  let account = await findOrgAccount(service, fresh.name);
  if (!account) {
    const acc = await saveRecord({ service, entity: "Account", data: { account_name: fresh.name, customer_type: "organization" }, actor: MONDAY_ACTOR });
    if (!acc.ok) return { ok: false, message: failText(acc.errors), errors: acc.errors };
    account = acc.record;
  }
  const startAt = start.patch;
  const data = {
    account_id: account.id,
    opportunity_title: fresh.name,
    requester_name: fresh.requester_name,
    requester_phone: fresh.requester_phone,
    requester_email: fresh.requester_email,
    ...startAt,
    ...fieldPatchFromItem(item, meta, startAt),
  };
  if (startAt.sales_status === "did_not_happen") data.loss_reason = lossReasonFromItem(item, meta);
  const res = await saveRecord({ service, entity: "Opportunity", data, actor: MONDAY_ACTOR });
  if (!res.ok) return { ok: false, message: failText(res.errors), errors: res.errors };
  const linked = await saveRecord({ service, entity: "Opportunity", id: res.record.id, mode: "import", data: { monday_item_id: String(item.id) } });
  if (!linked.ok) return { ok: false, message: failText(linked.errors), errors: linked.errors, record: res.record };
  return { ok: true, record: res.record };
}

// פנייה שעוד לא מקושרת ותואמת לפריט: אותו שם לקוח, ואותו תאריך מבוקש (או ששניהם בלי תאריך). רק התאמה יחידה.
function matchUnlinked(item, meta, unlinked, accounts) {
  const name = normName(item.name);
  const date = fieldPatchFromItem(item, meta, {}).requested_date || null;
  const hits = unlinked.filter((o) => normName(accounts.get(o.account_id)?.account_name || o.opportunity_title) === name && (o.requested_date || null) === date);
  return hits.length === 1 ? hits[0] : null;
}

async function loadState(service) {
  const opps = rowsOf(await service.entities.Opportunity.filter({}, { limit: 2000 }));
  const accounts = new Map(rowsOf(await service.entities.Account.filter({}, { limit: 2000 })).map((a) => [a.id, a]));
  const lecturers = rowsOf(await service.entities.Lecturer.filter({}, { limit: 2000 }));
  return { opps, accounts, lecturers };
}

// סנכרון מלא. dryRun — רק סופרים מה היה קורה, בלי לכתוב לשום מקום (תצוגה מקדימה לפני ההרצה הראשונה).
// pushUnlinked: false — משיכה בלבד (הבדיקה התקופתית); פניות בלי פריט נכתבות למאנדי בשמירה שלהן ובכפתור.
export async function syncSalesBoard(service, { dryRun = false, pushUnlinked = true, notify = false } = {}) {
  const meta = await boardMeta();
  const items = await listBoardItemsFull(SALES_BOARD_ID);
  const { opps, accounts, lecturers } = await loadState(service);
  const lecturerById = new Map(lecturers.map((l) => [l.id, l]));
  const lecturerByItem = new Map(lecturers.filter((l) => l.monday_item_id).map((l) => [String(l.monday_item_id), l]));
  const byItem = new Map(opps.filter((o) => o.monday_item_id).map((o) => [String(o.monday_item_id), o]));
  const unlinked = opps.filter((o) => !o.monday_item_id);
  const lookup = dryRun || !pushUnlinked ? makeLookup(service) : await preloadLookup(service);
  // lecturerMismatch: פניות שבמאנדי בחרו להן מרצה אחר מזה שבמערכת (השיבוץ נעשה רק במערכת — רק מתריעים).
  const stats = { created: 0, linked: 0, updated: 0, skipped: 0, rejected: [], failed: [], pushed: 0, lecturerMismatch: [] };

  for (const item of items) {
    if (!String(item.name || "").trim()) continue;
    try {
      let opp = byItem.get(String(item.id));
      if (!opp) {
        const match = matchUnlinked(item, meta, unlinked, accounts);
        if (match) {
          unlinked.splice(unlinked.indexOf(match), 1);
          stats.linked += 1;
          if (dryRun) continue;
          const res = await saveRecord({ service, entity: "Opportunity", id: match.id, mode: "import", data: { monday_item_id: String(item.id) } });
          if (!res.ok) { stats.failed.push(stuckEntry({ board: "sales", item, record: match, errors: res.errors })); continue; }
          // פנייה קיימת שקושרה — המערכת קובעת; הפריט מתעדכן לפיה.
          await pushOpportunity(service, match.id, { item, lookup, opp: { ...match, monday_item_id: String(item.id) } });
          continue;
        }
        if (importStageFor(itemStageLabel(item, meta)).skip) { stats.skipped += 1; continue; }
        stats.created += 1;
        if (dryRun) continue;
        await pause();
        const res = await createFromItem(service, item, meta, "status");
        if (!res.ok) { stats.created -= 1; stats.failed.push(stuckEntry({ board: "sales", item, record: res.record, errors: res.errors, message: res.message })); }
        continue;
      }
      const diff = lecturerMismatchOf(item, meta, opp, lecturerById.get(opp.assigned_lecturer_id || opp.requested_lecturer_id) || null);
      if (diff) {
        // שמות ממאנדי חסרים (רק מזהים) — משלימים מבורד המרצים שאצלנו.
        const ids = cellsOf(item, meta)(COL.lecturer)?.linked_item_ids || [];
        const names = diff.mondayNames.length ? diff.mondayNames : ids.map((id) => lecturerByItem.get(String(id))?.full_name).filter(Boolean);
        stats.lecturerMismatch.push(mismatchEntry({ item, opp, diff, mondayNames: names }));
      }
      const res = await applyItem(service, opp, item, meta, { dryRun, notify });
      if (res.status === "updated") stats.updated += 1;
      // שמירה שנכשלה (לא כלל של שלבים) — השורה תקועה עד שמתקנים אותה.
      if (res.status === "rejected" && res.errors) stats.failed.push(stuckEntry({ board: "sales", item, record: opp, errors: res.errors }));
      else if (res.status === "rejected") stats.rejected.push({ name: item.name, message: res.message });
    } catch (error) {
      stats.failed.push(stuckEntry({ board: "sales", item, record: byItem.get(String(item.id)) || null, message: error?.message || "הסנכרון נכשל" }));
    }
  }

  // פניות שאין להן פריט בבורד — נוצר להן פריט.
  for (const opp of pushUnlinked ? unlinked : []) {
    stats.pushed += 1;
    if (dryRun) continue;
    await pause();
    try {
      const res = await pushOpportunity(service, opp.id, { opp, lookup });
      if (!res.ok) { stats.pushed -= 1; stats.failed.push(stuckEntry({ board: "sales", record: opp, message: res.message })); }
    } catch (error) {
      stats.pushed -= 1;
      stats.failed.push(stuckEntry({ board: "sales", record: opp, message: error?.message || "הכתיבה למאנדי נכשלה" }));
    }
  }
  return stats;
}

// אירוע webhook ממאנדי: הפריט נקרא מחדש מהבורד (לא סומכים על תוכן האירוע), ורק אז מעודכנת הפנייה.
export async function handleSalesEvent(service, event) {
  const itemId = String(event?.pulseId || event?.itemId || "");
  if (!itemId || String(event?.boardId || "") !== SALES_BOARD_ID) return { status: "ignored" };
  if (["item_deleted", "delete_pulse", "item_archived", "archive_pulse"].includes(event.type)) return { status: "ignored" };
  const item = await getBoardItem(SALES_BOARD_ID, itemId);
  if (!item || !String(item.name || "").trim()) return { status: "ignored" };
  const meta = await boardMeta();
  const prefer = /move/i.test(event.type || "") ? "group" : "status";
  const [opp] = rowsOf(await service.entities.Opportunity.filter({ monday_item_id: itemId }, { limit: 1 }));
  // הערה על הפריט רק כשהאירוע עצמו הוא מעבר שלב (גרירה לקבוצה או שינוי «סטטוס ליד»).
  const statusColumn = meta.columns.find((c) => normName(c.title) === normName("סטטוס ליד"));
  const notify = prefer === "group" || (!!statusColumn && String(event.columnId || "") === statusColumn.id);
  if (opp) return applyItem(service, opp, item, meta, { prefer, notify });

  // פריט חדש: ייתכן שהמערכת עצמה יצרה אותו הרגע ועדיין לא שמרה את המזהה — מנסים קודם התאמה לפנייה קיימת
  // של אותו לקוח (שליפה ממוקדת, לא כל הטבלאות).
  const account = await findOrgAccount(service, String(item.name || "").trim());
  const candidates = account ? rowsOf(await service.entities.Opportunity.filter({ account_id: account.id }, { limit: 200 })) : [];
  const match = matchUnlinked(item, meta, candidates.filter((o) => !o.monday_item_id), new Map(account ? [[account.id, account]] : []));
  if (match) {
    await saveRecord({ service, entity: "Opportunity", id: match.id, mode: "import", data: { monday_item_id: itemId } });
    return { status: "linked" };
  }
  const res = await createFromItem(service, item, meta, prefer);
  if (res.skipped) return { status: "ignored" };
  return res.ok ? { status: "created" } : { status: "failed", message: res.message };
}
