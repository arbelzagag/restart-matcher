// ── דוח צל: בניית הדוח לכל בורד, בשרת. קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// משותף לדוח הצל (monday-shadow-fns) ולשלב הקישור (monday-link-fns), כדי ששניהם יחשבו את הזוגות באותה דרך.
// ב-Monday נקראים רק בורדי ה-test_sync. ב-Base44 נקראות הרשומות, וחוזרים רק השדות של הסנכרון.
// פרטי בנק לא יוצאים: מ-Base44 חוזר רק אם מולאו (bank_filled), ובעמודת הבנק ב-Monday התוכן מוחלף ב"(מולא)".
import { getBoardsStructure, getBoardsStructureCached, listShadowItems, listShadowItemsByIds } from "@/lib/monday/client.server";
import { shadowBoard } from "@/lib/monday/shadow/boards";
import { CONTACT_COLUMN_IDS, CONTACT_LABEL_COLUMNS, contactsShadow } from "@/lib/monday/shadow/contacts";
import { contactLinkIndex, preferredContactOf } from "@/lib/monday/shadow/contact-links";
import { COLLECTION_COLUMN_IDS, COLLECTION_LABEL_COLUMNS, LECTURE_COLLECTION_STATUS, collectionShadow } from "@/lib/monday/shadow/collection";
import { CUSTOMER_COLUMN_IDS, CUSTOMER_LABEL_COLUMNS, customersShadow } from "@/lib/monday/shadow/customers";
import { FEEDBACK_COLUMN_IDS, feedbackShadow } from "@/lib/monday/shadow/feedback";
import { LECTURE_COLUMN_IDS, LECTURE_LABEL_COLUMNS, lecturesShadow } from "@/lib/monday/shadow/lectures";
import { LECTURER_COLUMNS, LECTURER_COLUMN_IDS, lecturersShadow } from "@/lib/monday/shadow/lecturers";
import { pairInfo, structureChecks } from "@/lib/monday/shadow/linked";
import { PAYMENT_COLUMN_IDS, PAYMENT_LABEL_COLUMNS, paymentsShadow } from "@/lib/monday/shadow/payments";
import { SALES_COLUMN_IDS, SALES_LABEL_COLUMNS, salesShadow } from "@/lib/monday/shadow/sales";
import { blank, columnsOf, labelSets, readText } from "@/lib/monday/shadow/values";
import { LABEL_COLUMNS } from "@/lib/monday/sync/label-columns";
import { pushTarget } from "@/lib/monday/push/config";
import { MONDAY_SYNC, MONDAY_SYNC_STATUS } from "@/lib/monday/sync/config";
import { bankSig, bankText, textSig } from "@/lib/monday/sync/bank-text";
import { base44LabelIndex } from "@/lib/monday/sync/labels";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k] ?? null]));
const byId = (rows) => new Map(rows.map((r) => [String(r.id), r]));

// השדות שהסנכרון משתמש בהם, לכל ישות. שאר השדות (למשל פרטי בנק) לא יוצאים מהשרת.
const FIELDS = {
  // כלל 8: פרטי חשבונית, אופני הרצאה, שפות ואזורים.
  Lecturer: ["id", "full_name", "email", "phone", "lecturer_stage", "monday_item_id", "invoice_type", "invoice_name", "business_id", "lecture_modes", "languages", "regions"],
  Opportunity: [
    "id", "monday_item_id", "inquiry_number", "account_id", "requester_contact_id", "opportunity_title", "sales_status", "operational_status",
    "requested_date", "requested_time", "requested_location", "requested_location_lat", "requested_location_lng", "event_purpose", "audience_description", "attendees_range",
    "quoted_amount", "lead_source", "loss_reason", "is_volunteer", "is_accessible", "invitation_sent", "next_followup_at",
    "internal_notes", "requested_lecturer_id", "assigned_lecturer_id", "confirmed_datetime", "confirmed_location",
    "lecturer_fee", "actual_attendees", "no_client_charge", "requester_name", "requester_email", "requester_phone",
    "client_payment_status", "lecturer_payment_status",
    // כלל 8.
    "lecture_format", "close_note", "not_held_reason", "client_payment_amount", "client_payment_note", "created_date",
    // כלל 7.
    "client_payment_date",
  ],
  Account: [
    "id", "monday_item_id", "account_name", "customer_type", "account_category", "industry", "registration_number",
    "address", "phone", "email", "website_domain", "primary_contact_id",
    // מי נוצר ראשון, כשכמה לקוחות חדשים נראים כפולים (createGuard): רק לראשון נוצר פריט.
    "created_date",
  ],
  Contact: ["id", "full_name", "email", "phone", "job_title", "department", "contact_status"],
  // שיוך אנשי קשר ללקוחות: איש הקשר המועדף (בורד הלקוחות) והלקוח של איש קשר (בורד אנשי הקשר).
  ContactAccount: ["id", "contact_id", "account_id", "contact_account_status", "created_date"],
  Value: ["id", "value_name", "monday_label_id"],
  OpportunityValue: ["opportunity_id", "value_id"],
  // משובים (31.12). comment: עותק התשובות, לטבלה שעוד אין בה עמודה לכל שאלה. בלי הקישור האישי ובלי פרטי הקשר.
  LectureFeedback: [
    "id", "opportunity_id", "org_name", "filler_name", "lecture_date", "rating", "attendees_count",
    "recommend_text", "takeaway_text", "hear_more_text", "keep_text", "improve_text", "comment", "submitted_at",
  ],
};
// לסנכרון בשמירה: שינוי בשדה שלא ברשימה לא משפיע על Monday, ולכן לא מסונכרן.
export const SYNC_READ_FIELDS = FIELDS;
const LIMITS = { Lecturer: 500, Opportunity: 500, Account: 500, Contact: 1000, ContactAccount: 2000, Value: 500, OpportunityValue: 2000, LectureFeedback: 500 };
// שדות מחושבים בשרת, במקום שדות רגישים: רק אם מולאו פרטי בנק (החלטה 7), בלי התוכן.
const DERIVED = {
  // מולא = יש שורה לכתוב ל-Monday (אותה הגדרה שהסנכרון יכתוב לפיה). התוכן עצמו לא יוצא מהשרת.
  Lecturer: { bank_filled: (r) => bankText(r) !== null },
};

// ערכים לשימוש השרת בלבד, מהרשומה המלאה: לא נכנסים לרשומות שבדוח (שחוזרות לדפדפן) — רק ל-__server של הדוח.
// טביעת פרטי הבנק של מרצה: הסנכרון מזהה שינוי בפרטים בלי לקרוא או להעביר את התוכן (28.12).
const SERVER_ONLY = {
  Lecturer: { bankSigs: (r) => bankSig(r) },
};

// קריאת ישויות מ-Base44, עם סימון אם הקריאה נעצרה במגבלה.
// cache (לא חובה): Map משותף לכמה דוחות באותה הרצה, כדי שכל ישות תיקרא פעם אחת.
async function readEntities(service, names, cache = null) {
  const readOne = (n) => service.entities[n].filter({}, { limit: LIMITS[n] });
  const lists = await Promise.all(
    names.map((n) => {
      if (!cache) return readOne(n);
      if (!cache.has(n)) cache.set(n, readOne(n));
      return cache.get(n);
    })
  );
  const data = {};
  const truncated = [];
  const server = {};
  names.forEach((n, i) => {
    const rows = rowsOf(lists[i]);
    const derived = Object.entries(DERIVED[n] || {});
    data[n] = rows.map((r) => ({ ...pick(r, FIELDS[n]), ...Object.fromEntries(derived.map(([k, fn]) => [k, fn(r)])) }));
    for (const [k, fn] of Object.entries(SERVER_ONLY[n] || {})) server[k] = new Map(rows.map((r) => [String(r.id), fn(r)]));
    // has_more: השרת החזיר דף אחד מתוך כמה (גם כשהדף קטן מהמגבלה שביקשנו) — הקריאה לא מלאה.
    if (rows.length >= LIMITS[n] || lists[i]?.has_more === true) truncated.push(n);
  });
  return { data, truncated, server };
}

// מבנה הבורד ← תוויות לכל עמודה (פעילות, מושבתות, ושמות לפי מזהה). ttlMs: מבנה שנקרא לאחרונה (סנכרון אוטומטי).
export async function readLabels(boardId, columnIds, ttlMs = 0) {
  const structure = await getBoardsStructureCached([boardId], ttlMs);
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

// opts.itemIds: רק הפריטים האלה מ-Monday (סנכרון של רשומות בודדות). opts.cache: קריאות Base44 משותפות. opts.ttlMs: מבנה מזיכרון.
// גם עמודת "סטטוס סנכרון" של הבורד (שלב 2, כלל 6), כדי שהסנכרון ידע מה כתוב בה. הדוח עצמו לא משתמש בה.
const withStatus = (board, columns) => {
  const col = MONDAY_SYNC_STATUS.enabled ? pushTarget(board.key)?.statusColumn : null;
  return col && !columns.includes(col) ? [...columns, col] : columns;
};
const readItems = (board, columns, opts) => {
  const cols = withStatus(board, columns);
  return opts.itemIds ? listShadowItemsByIds(board.id, opts.itemIds, cols) : listShadowItems(board.id, cols);
};

async function lecturersReport(service, board, opts = {}) {
  const [structure, monday, base44] = await Promise.all([
    getBoardsStructureCached([board.id], opts.ttlMs || 0),
    readItems(board, LECTURER_COLUMN_IDS, opts),
    readEntities(service, ["Lecturer"], opts.cache),
  ]);
  const columns = structure.boards?.[0]?.columns || [];
  const lecturers = base44.data.Lecturer;
  const report = lecturersShadow({ items: monday.items, lecturers, columns });
  return {
    ...report,
    source: { mondayItems: redact(monday.items, [LECTURER_COLUMNS.bank]), base44Records: lecturers },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated },
    // לסנכרון בלבד (מוצא מהדוח לפני שהוא חוזר לדפדפן): טביעת פרטי הבנק בכל צד — של הרשומה ב-Base44, ושל הטקסט
    // בעמודה ב-Monday (מהקריאה, לפני ההסתרה). כך הסנכרון משווה את התוכן בלי להעביר אותו.
    __server: {
      extra: {
        bankSigs: base44.server.bankSigs,
        mondayBankSigs: new Map(monday.items.map((i) => [String(i.id), textSig(readText(columnsOf(i)[LECTURER_COLUMNS.bank]).value)])),
      },
    },
  };
}

async function salesReport(service, board, opts = {}) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, SALES_LABEL_COLUMNS, opts.ttlMs || 0),
    readItems(board, SALES_COLUMN_IDS, opts),
    readEntities(service, ["Opportunity", "Account", "Contact", "Lecturer", "Value", "OpportunityValue"], opts.cache),
  ]);
  const d = base44.data;
  // שמות הערכים של כל פנייה, לפי הגדרת העמודה (אותה הגדרה שהסנכרון יכתוב לפיה).
  const valuesByOpp = base44LabelIndex(LABEL_COLUMNS.sales_values, d);
  const ctx = { labels, accounts: byId(d.Account), contacts: byId(d.Contact), lecturers: byId(d.Lecturer), values: d.Value, valuesByOpp };
  return {
    ...salesShadow({ items: monday.items, opportunities: d.Opportunity, ctx }),
    // לשרת בלבד (הדחיפה): אותו הקשר שהדוח חושב לפיו. מוצא מהדוח לפני שהוא חוזר לדפדפן.
    __server: { ctx },
    columnLabels: labelsOut(labels),
    source: {
      mondayItems: monday.items,
      base44Records: d.Opportunity,
      base44Related: { Account: d.Account, Contact: d.Contact, Value: d.Value, OpportunityValue: d.OpportunityValue },
    },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

async function lecturesReport(service, board, opts = {}) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, LECTURE_LABEL_COLUMNS, opts.ttlMs || 0),
    readItems(board, LECTURE_COLUMN_IDS, opts),
    readEntities(service, ["Opportunity", "Account", "Contact", "Lecturer"], opts.cache),
  ]);
  const d = base44.data;
  const ctx = { labels, accounts: byId(d.Account), contacts: byId(d.Contact), lecturers: byId(d.Lecturer) };
  return {
    ...lecturesShadow({ items: monday.items, opportunities: d.Opportunity, ctx }),
    // לשרת בלבד (שלב הדחיפה): אותו הקשר שהדוח חושב לפיו. לא חוזר לדפדפן.
    __server: { ctx },
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: d.Opportunity, base44Related: { Account: d.Account, Contact: d.Contact, Lecturer: d.Lecturer } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

async function customersReport(service, board, opts = {}) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, CUSTOMER_LABEL_COLUMNS, opts.ttlMs || 0),
    readItems(board, CUSTOMER_COLUMN_IDS, opts),
    readEntities(service, ["Account", "Contact", "Opportunity", "ContactAccount"], opts.cache),
  ]);
  const d = base44.data;
  const { contactsOfAccount } = contactLinkIndex(d.ContactAccount);
  const ctx = { labels, contacts: byId(d.Contact), contactsOfAccount, oppsByAccount: groupBy(d.Opportunity, (o) => String(o.account_id)) };
  // preferred_contact_id: מחושב (לא שדה ב-Base44) — איש הקשר שהסנכרון כותב אליו את פרטי איש הקשר מהבורד (sync/config).
  const accounts = d.Account.map((a) => ({ ...a, preferred_contact_id: preferredContactOf(a, ctx)?.id || null }));
  return {
    ...customersShadow({ items: monday.items, accounts, ctx }),
    // לשרת בלבד (שלב הדחיפה): אותו הקשר שהדוח חושב לפיו. לא חוזר לדפדפן.
    __server: { ctx },
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: accounts, base44Related: { Contact: d.Contact, Opportunity: d.Opportunity, ContactAccount: d.ContactAccount } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated },
  };
}

// אנשי קשר (25.12): כל איש קשר מול פריט. "לקוח" — הלקוח העכשווי של איש הקשר.
async function contactsReport(service, board, opts = {}) {
  const [labels, monday, base44] = await Promise.all([
    readLabels(board.id, CONTACT_LABEL_COLUMNS, opts.ttlMs || 0),
    readItems(board, CONTACT_COLUMN_IDS, opts),
    readEntities(service, ["Contact", "ContactAccount", "Account"], opts.cache),
  ]);
  const d = base44.data;
  const { accountOfContact } = contactLinkIndex(d.ContactAccount);
  const ctx = { labels, accounts: byId(d.Account), accountOfContact };
  return {
    ...contactsShadow({ items: monday.items, contacts: d.Contact, ctx }),
    // לשרת בלבד (שלב הדחיפה): אותו הקשר שהדוח חושב לפיו. לא חוזר לדפדפן.
    __server: { ctx },
    columnLabels: labelsOut(labels),
    source: { mondayItems: monday.items, base44Records: d.Contact, base44Related: { Account: d.Account, ContactAccount: d.ContactAccount } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

// ── בורדים של Monday (תשלומים, גבייה): קישורים ומראות בלבד. ──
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
  const source = lecturersShadow({ items: linked.items, lecturers: d.Lecturer, columns: cols.get(lect.id) || [] });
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

// הפריט של כל הרצאה בבורד ההרצאות, מזיכרון הסנכרון (בלי קריאה ל-Monday): Map(פנייה ← פריט).
async function lectureItemsOf(service, opportunityIds) {
  const ids = [...new Set(opportunityIds.filter(Boolean).map(String))];
  if (!ids.length) return new Map();
  const rows = rowsOf(await service.entities[MONDAY_SYNC.itemEntity].filter({ board_key: "lectures", record_id: { $in: ids } }, { limit: MONDAY_SYNC.itemRowsMax }));
  const linked = rows.filter((r) => r.item_id && r.synced_at).sort((a, b) => String(a.synced_at).localeCompare(String(b.synced_at)));
  return new Map(linked.map((r) => [String(r.record_id), String(r.item_id)]));
}

// משובים (31.12): כל משוב שהלקוח מילא מול פריט, עם ההרצאה, הלקוח והמרצה של הפנייה.
async function feedbackReport(service, board, opts = {}) {
  const [monday, base44] = await Promise.all([
    readItems(board, FEEDBACK_COLUMN_IDS, opts),
    readEntities(service, ["LectureFeedback", "Opportunity", "Account", "Lecturer"], opts.cache),
  ]);
  const d = base44.data;
  const lectureItems = await lectureItemsOf(service, d.LectureFeedback.filter((f) => f.submitted_at).map((f) => f.opportunity_id));
  const ctx = { labels: new Map(), opportunities: byId(d.Opportunity), accounts: byId(d.Account), lecturers: byId(d.Lecturer), lectureItems };
  return {
    ...feedbackShadow({ items: monday.items, feedbacks: d.LectureFeedback, ctx }),
    // לשרת בלבד (שלב הדחיפה): אותו הקשר שהדוח חושב לפיו. לא חוזר לדפדפן.
    __server: { ctx },
    columnLabels: {},
    source: { mondayItems: monday.items, base44Records: d.LectureFeedback, base44Related: { Opportunity: d.Opportunity, Account: d.Account, Lecturer: d.Lecturer } },
    truncated: { monday: monday.truncated, base44: base44.truncated.length > 0, base44Entities: base44.truncated, relationsBasic: !!monday.basic },
  };
}

export const REPORTS = {
  lecturers: lecturersReport,
  sales: salesReport,
  lectures: lecturesReport,
  customers: customersReport,
  contacts: contactsReport,
  payments: paymentsReport,
  collection: collectionReport,
  feedback: feedbackReport,
};

// בניית הדוח לבורד לפי המפתח שלו. בורד שעוד לא נכנס לדוח נדחה.
// opts (לא חובה, הבורדים של הסנכרון בלבד): itemIds — רק הפריטים האלה מ-Monday; cache; ttlMs. ראו readItems.
export async function buildShadowReport(service, key, opts = {}) {
  const board = shadowBoard(key);
  const build = REPORTS[board?.key];
  if (!board?.ready || !build) throw Object.assign(new Error("הבורד הזה עוד לא נכנס לדוח הצל"), { status: 400 });
  // __server: נתונים לשימוש השרת בלבד. מוצאים מהדוח, כדי שלא יחזרו לדפדפן.
  const { __server, ...report } = await build(service, board, opts);
  return { board, report, server: __server || null };
}
