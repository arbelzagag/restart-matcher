// ── כלי פיתוח: דוח צל. למנהל בלבד, קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// מהדפדפן מגיע רק שם הבורד מתוך רשימה סגורה. הבורד, העמודות והשאילתה קבועים בקוד.
// ב-Monday נקראים רק בורדי ה-test_sync. ב-Base44 נקראות הרשומות, וחוזרים לדפדפן רק השדות של הסנכרון.
// התשובה כוללת גם את הנתונים כפי שנקראו (source), כדי לאתר תקלות בפענוח. בבורדי test_sync הפרטים פיקטיביים.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure, listShadowItems } from "@/lib/monday/client.server";
import { SHADOW_BOARD_KEYS, shadowBoard } from "@/lib/monday/shadow/boards";
import { CUSTOMER_COLUMN_IDS, CUSTOMER_LABEL_COLUMNS, customersShadow } from "@/lib/monday/shadow/customers";
import { LECTURE_COLUMN_IDS, LECTURE_LABEL_COLUMNS, lecturesShadow } from "@/lib/monday/shadow/lectures";
import { LECTURER_COLUMNS, LECTURER_COLUMN_IDS, lecturersShadow } from "@/lib/monday/shadow/lecturers";
import { SALES_COLUMN_IDS, SALES_LABEL_COLUMNS, salesShadow } from "@/lib/monday/shadow/sales";
import { labelSets } from "@/lib/monday/shadow/values";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k] ?? null]));
const byId = (rows) => new Map(rows.map((r) => [String(r.id), r]));

// השדות שהסנכרון משתמש בהם, לכל ישות. שאר השדות (למשל פרטי בנק) לא יוצאים מהשרת.
const FIELDS = {
  Lecturer: ["id", "full_name", "email", "phone", "lecturer_stage", "monday_item_id"],
  Opportunity: [
    "id", "monday_item_id", "account_id", "requester_contact_id", "opportunity_title", "sales_status", "operational_status",
    "requested_date", "requested_time", "requested_location", "event_purpose", "audience_description", "attendees_range",
    "quoted_amount", "lead_source", "loss_reason", "is_volunteer", "is_accessible", "invitation_sent", "next_followup_at",
    "internal_notes", "requested_lecturer_id", "assigned_lecturer_id", "confirmed_datetime", "confirmed_location",
    "lecturer_fee", "actual_attendees", "no_client_charge", "requester_name", "requester_email", "requester_phone",
  ],
  Account: [
    "id", "monday_item_id", "account_name", "customer_type", "account_category", "industry", "registration_number",
    "address", "phone", "email", "primary_contact_id",
  ],
  Contact: ["id", "full_name", "email", "phone", "job_title"],
  Value: ["id", "value_name", "monday_label_id"],
  OpportunityValue: ["opportunity_id", "value_id"],
};
const LIMITS = { Lecturer: 500, Opportunity: 500, Account: 500, Contact: 1000, Value: 500, OpportunityValue: 2000 };

// קריאת ישויות מ-Base44, עם סימון אם הקריאה נעצרה במגבלה.
async function readEntities(service, names) {
  const lists = await Promise.all(names.map((n) => service.entities[n].filter({}, { limit: LIMITS[n] })));
  const data = {};
  const truncated = [];
  names.forEach((n, i) => {
    const rows = rowsOf(lists[i]);
    data[n] = rows.map((r) => pick(r, FIELDS[n]));
    if (rows.length >= LIMITS[n]) truncated.push(n);
  });
  return { data, truncated };
}

// מבנה הבורד ← תוויות לכל עמודה (פעילות, מושבתות, ושמות לפי מזהה).
async function readLabels(boardId, columnIds) {
  const structure = await getBoardsStructure([boardId]);
  const columns = structure.boards?.[0]?.columns || [];
  return new Map(columns.filter((c) => columnIds.includes(c.id)).map((c) => [c.id, labelSets(c)]));
}

// ids: שם התווית לפי המזהה שלה, כדי שאפשר יהיה לשחזר את הדוח מקובץ ה-JSON.
const labelsOut = (labels) =>
  Object.fromEntries([...labels].map(([id, l]) => [id, { active: [...l.active], inactive: [...l.inactive], ids: Object.fromEntries(l.names) }]));
const groupBy = (rows, keyOf) => {
  const map = new Map();
  for (const r of rows) map.set(keyOf(r), [...(map.get(keyOf(r)) || []), r]);
  return map;
};

async function lecturersReport(service, board) {
  const [structure, monday, base44] = await Promise.all([
    getBoardsStructure([board.id]),
    listShadowItems(board.id, LECTURER_COLUMN_IDS),
    readEntities(service, ["Lecturer"]),
  ]);
  const columns = structure.boards?.[0]?.columns || [];
  const lecturers = base44.data.Lecturer;
  const report = lecturersShadow({ items: monday.items, lecturers, stageColumn: columns.find((c) => c.id === LECTURER_COLUMNS.stage) });
  return {
    ...report,
    source: { mondayItems: monday.items, base44Records: lecturers },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated },
  };
}

async function salesReport(service, board) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, SALES_LABEL_COLUMNS),
    listShadowItems(board.id, SALES_COLUMN_IDS),
    readEntities(service, ["Opportunity", "Account", "Contact", "Lecturer", "Value", "OpportunityValue"]),
  ]);
  const d = base44.data;
  const valueById = byId(d.Value);
  const linked = d.OpportunityValue.filter((l) => valueById.has(String(l.value_id)));
  const valuesByOpp = new Map([...groupBy(linked, (l) => String(l.opportunity_id))].map(([k, list]) => [k, list.map((l) => valueById.get(String(l.value_id)))]));
  const ctx = { labels, accounts: byId(d.Account), contacts: byId(d.Contact), lecturers: byId(d.Lecturer), values: d.Value, valuesByOpp };
  return {
    ...salesShadow({ items: monday.items, opportunities: d.Opportunity, ctx }),
    columnLabels: labelsOut(labels),
    source: {
      mondayItems: monday.items,
      base44Records: d.Opportunity,
      base44Related: { Account: d.Account, Contact: d.Contact, Value: d.Value, OpportunityValue: d.OpportunityValue },
    },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

async function lecturesReport(service, board) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, LECTURE_LABEL_COLUMNS),
    listShadowItems(board.id, LECTURE_COLUMN_IDS),
    readEntities(service, ["Opportunity", "Account", "Contact", "Lecturer"]),
  ]);
  const d = base44.data;
  const ctx = { labels, accounts: byId(d.Account), contacts: byId(d.Contact), lecturers: byId(d.Lecturer) };
  return {
    ...lecturesShadow({ items: monday.items, opportunities: d.Opportunity, ctx }),
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: d.Opportunity, base44Related: { Account: d.Account, Contact: d.Contact, Lecturer: d.Lecturer } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

async function customersReport(service, board) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, CUSTOMER_LABEL_COLUMNS),
    listShadowItems(board.id, CUSTOMER_COLUMN_IDS),
    readEntities(service, ["Account", "Contact", "Opportunity"]),
  ]);
  const d = base44.data;
  const ctx = { labels, contacts: byId(d.Contact), oppsByAccount: groupBy(d.Opportunity, (o) => String(o.account_id)) };
  return {
    ...customersShadow({ items: monday.items, accounts: d.Account, ctx }),
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: d.Account, base44Related: { Contact: d.Contact, Opportunity: d.Opportunity } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated },
  };
}

const REPORTS = { lecturers: lecturersReport, sales: salesReport, lectures: lecturesReport, customers: customersReport };

export const readMondayShadow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SHADOW_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const board = shadowBoard(data.board);
    const build = REPORTS[board?.key];
    if (!board?.ready || !build) throw Object.assign(new Error("הבורד הזה עוד לא נכנס לדוח הצל"), { status: 400 });
    const report = await build(context.getBase44().asServiceRole, board);
    return { readAt: new Date().toISOString(), board: { key: board.key, id: board.id, name: board.name }, ...report };
  });
