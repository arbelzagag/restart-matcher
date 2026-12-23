// ── כלי פיתוח: דוח צל. למנהל בלבד, קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// מהדפדפן מגיע רק שם הבורד מתוך רשימה סגורה. הבורד, העמודות והשאילתה קבועים בקוד.
// ב-Monday נקראים רק בורדי ה-test_sync. ב-Base44 נקראות הרשומות, וחוזרים לדפדפן רק השדות של הסנכרון.
// התשובה כוללת גם את הנתונים כפי שנקראו (source), כדי לאתר תקלות בפענוח. בבורדי test_sync הפרטים פיקטיביים.
// פרטי בנק לא יוצאים: מ-Base44 חוזר רק אם מולאו (bank_filled), ובעמודת הבנק ב-Monday התוכן מוחלף ב"(מולא)".
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure, listShadowItems } from "@/lib/monday/client.server";
import { SHADOW_BOARD_KEYS, shadowBoard } from "@/lib/monday/shadow/boards";
import { COLLECTION_COLUMN_IDS, COLLECTION_LABEL_COLUMNS, LECTURE_COLLECTION_STATUS, collectionShadow } from "@/lib/monday/shadow/collection";
import { CUSTOMER_COLUMN_IDS, CUSTOMER_LABEL_COLUMNS, customersShadow } from "@/lib/monday/shadow/customers";
import { FEEDBACK_COLUMN_IDS, FEEDBACK_LABEL_COLUMNS, feedbackShadow } from "@/lib/monday/shadow/feedback";
import { LECTURE_COLUMN_IDS, LECTURE_LABEL_COLUMNS, lecturesShadow } from "@/lib/monday/shadow/lectures";
import { LECTURER_COLUMNS, LECTURER_COLUMN_IDS, lecturersShadow } from "@/lib/monday/shadow/lecturers";
import { pairInfo, structureChecks } from "@/lib/monday/shadow/linked";
import { PAYMENT_COLUMN_IDS, PAYMENT_LABEL_COLUMNS, paymentsShadow } from "@/lib/monday/shadow/payments";
import { SALES_COLUMN_IDS, SALES_LABEL_COLUMNS, salesShadow } from "@/lib/monday/shadow/sales";
import { blank, labelSets } from "@/lib/monday/shadow/values";
import { LABEL_COLUMNS } from "@/lib/monday/sync/label-columns";
import { bankText } from "@/lib/monday/sync/bank-text";
import { base44LabelIndex } from "@/lib/monday/sync/labels";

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
    "client_payment_status", "lecturer_payment_status",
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
// שדות מחושבים בשרת, במקום שדות רגישים: רק אם מולאו פרטי בנק (החלטה 7), בלי התוכן.
const DERIVED = {
  // מולא = יש שורה לכתוב ל-Monday (אותה הגדרה שהסנכרון יכתוב לפיה). התוכן עצמו לא יוצא מהשרת.
  Lecturer: { bank_filled: (r) => bankText(r) !== null },
};

// קריאת ישויות מ-Base44, עם סימון אם הקריאה נעצרה במגבלה.
async function readEntities(service, names) {
  const lists = await Promise.all(names.map((n) => service.entities[n].filter({}, { limit: LIMITS[n] })));
  const data = {};
  const truncated = [];
  names.forEach((n, i) => {
    const rows = rowsOf(lists[i]);
    const derived = Object.entries(DERIVED[n] || {});
    data[n] = rows.map((r) => ({ ...pick(r, FIELDS[n]), ...Object.fromEntries(derived.map(([k, fn]) => [k, fn(r)])) }));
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
// מבנה כמה בורדים ← עמודות לפי מזהה בורד, ותוויות לעמודות שביקשו.
const columnsByBoard = (structure) => new Map((structure.boards || []).map((b) => [String(b.id), b.columns || []]));
const labelsFrom = (columns, ids) => new Map((columns || []).filter((c) => ids.includes(c.id)).map((c) => [c.id, labelSets(c)]));
// עמודה רגישה בפריטים שחוזרים לדפדפן: התוכן מוחלף ב"(מולא)". הדוח עצמו קורא אותה רק כדי לדעת אם מולאה.
const redact = (items, columnIds) =>
  items.map((item) => ({
    ...item,
    column_values: (item.column_values || []).map((c) =>
      columnIds.includes(c.id) ? { ...c, text: blank(c.text) ? c.text : "(מולא)", value: blank(c.text) ? c.value : null } : c
    ),
  }));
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
    source: { mondayItems: redact(monday.items, [LECTURER_COLUMNS.bank]), base44Records: lecturers },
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
  // שמות הערכים של כל פנייה, לפי הגדרת העמודה (אותה הגדרה שהסנכרון יכתוב לפיה).
  const valuesByOpp = base44LabelIndex(LABEL_COLUMNS.sales_values, d);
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

// ── בורדים של Monday (תשלומים, גבייה) ובורד שבצד (משובים): קישורים ומראות בלבד. ──
// הקישורים נפתרים דרך הדוח של בורד המקור (מרצים / הרצאות), כדי לדעת לאיזו רשומה ב-Base44 כל פריט מקושר שייך.

async function paymentsReport(service, board) {
  const lect = shadowBoard("lecturers");
  const [structure, monday, linked, base44] = await Promise.all([
    getBoardsStructure([board.id, lect.id]),
    listShadowItems(board.id, PAYMENT_COLUMN_IDS),
    listShadowItems(lect.id, LECTURER_COLUMN_IDS),
    readEntities(service, ["Lecturer", "Opportunity"]),
  ]);
  const cols = columnsByBoard(structure);
  const d = base44.data;
  const source = lecturersShadow({ items: linked.items, lecturers: d.Lecturer, stageColumn: (cols.get(lect.id) || []).find((c) => c.id === LECTURER_COLUMNS.stage) });
  const labels = labelsFrom(cols.get(board.id), PAYMENT_LABEL_COLUMNS);
  const { checks, brokenMirrors } = structureChecks(board.id, cols);
  const ctx = { labels, checks, brokenMirrors, lecturerPairs: pairInfo(source), lecturers: byId(d.Lecturer), opportunityList: d.Opportunity, sourceItems: byId(linked.items) };
  return {
    ...paymentsShadow({ items: monday.items, ctx }),
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, linkedBoardItems: redact(linked.items, [LECTURER_COLUMNS.bank]), base44Records: d.Lecturer, base44Related: { Opportunity: d.Opportunity } },
    truncated: { monday: monday.truncated || linked.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!(monday.basic || linked.basic) },
  };
}

async function collectionReport(service, board) {
  const lec = shadowBoard("lectures");
  const [structure, monday, linked, base44] = await Promise.all([
    getBoardsStructure([board.id, lec.id]),
    listShadowItems(board.id, COLLECTION_COLUMN_IDS),
    listShadowItems(lec.id, [...LECTURE_COLUMN_IDS, LECTURE_COLLECTION_STATUS]),
    readEntities(service, ["Opportunity", "Account", "Contact", "Lecturer"]),
  ]);
  const cols = columnsByBoard(structure);
  const d = base44.data;
  const source = lecturesShadow({
    items: linked.items,
    opportunities: d.Opportunity,
    ctx: { labels: labelsFrom(cols.get(lec.id), LECTURE_LABEL_COLUMNS), accounts: byId(d.Account), contacts: byId(d.Contact), lecturers: byId(d.Lecturer) },
  });
  const labels = labelsFrom(cols.get(board.id), COLLECTION_LABEL_COLUMNS);
  const { checks, brokenMirrors } = structureChecks(board.id, cols);
  const ctx = { labels, checks, brokenMirrors, lecturePairs: pairInfo(source), opportunities: byId(d.Opportunity), sourceItems: byId(linked.items) };
  return {
    ...collectionShadow({ items: monday.items, ctx }),
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, linkedBoardItems: linked.items, base44Records: d.Opportunity, base44Related: { Account: d.Account, Lecturer: d.Lecturer } },
    truncated: { monday: monday.truncated || linked.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!(monday.basic || linked.basic) },
  };
}

async function feedbackReport(service, board) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, FEEDBACK_LABEL_COLUMNS),
    listShadowItems(board.id, FEEDBACK_COLUMN_IDS),
    readEntities(service, ["Lecturer", "Opportunity", "Account"]),
  ]);
  const d = base44.data;
  const ctx = { labels, lecturers: byId(d.Lecturer), accounts: byId(d.Account), opportunities: byId(d.Opportunity), opportunityList: d.Opportunity };
  return {
    ...feedbackShadow({ items: monday.items, ctx }),
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: d.Opportunity, base44Related: { Lecturer: d.Lecturer, Account: d.Account } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated },
  };
}

const REPORTS = {
  lecturers: lecturersReport,
  sales: salesReport,
  lectures: lecturesReport,
  customers: customersReport,
  payments: paymentsReport,
  collection: collectionReport,
  feedback: feedbackReport,
};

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
