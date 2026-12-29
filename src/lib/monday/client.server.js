// שכבת השרת היחידה שמדברת עם Monday API.
// המפתח נקרא מהסוד MondayApi, וכל בקשה נבדקת מול רשימת הבורדים המורשית לפני שהיא יוצאת.
import { secrets } from "base44:runtime";
import { isAllowedBoard } from "@/lib/monday/boards";
import { NEVER_READ_BOARDS, isStructureBoard, isTestSyncName } from "@/lib/monday/structure-boards";
import { isLinkTarget } from "@/lib/monday/link/config";
import { MONDAY_PUSH, isPushTarget, pushGroups } from "@/lib/monday/push/config";

const API_URL = "https://api.monday.com/v2";
const API_VERSION = "2024-10";
const PAGE_SIZE = 100;
const MAX_PAGES = 20;

function token() {
  const key = secrets.get("MondayApi");
  if (!key) throw new Error("חסר מפתח Monday API (MondayApi)");
  return key;
}

// האם הוגדר מפתח Monday — בלי מפתח (למשל בסביבת פיתוח) הסנכרון האוטומטי של הפניות לא רץ.
export const mondayConfigured = () => !!secrets.get("MondayApi");

// בורד שאינו ברשימה המורשית נדחה כאן — לא לפניו ולא אחריו.
export function assertBoard(boardId) {
  if (!isAllowedBoard(boardId)) {
    throw Object.assign(new Error("בורד Monday אינו מורשה"), { status: 403 });
  }
  return String(boardId);
}

async function request(query, variables = {}) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token(),
      "API-Version": API_VERSION,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  const message = json?.errors?.[0]?.message;
  if (!res.ok || message) throw new Error(message || `Monday API החזיר שגיאה (${res.status})`);
  return json.data;
}

// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. לא למזג ל-main — עושים revert אחרי שהנתונים נאספו. ──
// קריאה בלבד: יוצאת רק שאילתת query. טקסט שאינו מתחיל ב-query או שמופיעה בו המילה mutation נדחה לפני שהוא יוצא.
export function assertReadOnly(query) {
  const text = String(query ?? "");
  if (!/^\s*query\b/.test(text) || /mutation/i.test(text)) {
    throw Object.assign(new Error("רק שאילתת קריאה מותרת מול Monday"), { status: 400 });
  }
  return text;
}

// מי מחזיק את מפתח ה-API: מספר המשתמש ושמו. קריאה בלבד, בלי בורדים.
// משמש את יומן ה-webhook: כך רואים אילו התראות נוצרו מהכתיבה של הסנכרון עצמו.
export async function getKeyUser() {
  const data = await request(assertReadOnly("query { me { id name } }"));
  return data?.me ? { id: String(data.me.id), name: String(data.me.name ?? "") } : null;
}

// מבנה בלבד: שם הבורד, העמודות (כולל ההגדרות — תוויות, קישורים לבורדים, נוסחאות) והקבוצות. בלי פריטים ובלי נתוני לקוחות.
const STRUCTURE_FULL = `id name state board_kind items_count workspace_id
  columns { id title type description settings_str archived }
  groups { id title position archived deleted }`;
// אם Monday דוחה שדה מהרשימה המלאה (גרסת API) — אותה קריאה עם השדות הבסיסיים בלבד.
const STRUCTURE_BASIC = `id name
  columns { id title type settings_str }
  groups { id title }`;
const structureQuery = (fields) => `query ($ids: [ID!]) { boards(ids: $ids, state: all) { ${fields} } }`;

// בורד שאינו ברשימת בורדי ה-test_sync נדחה כאן, לפני שיוצאת בקשה. זו רשימה נפרדת מהרשימה המורשית לכתיבה.
function assertStructureBoard(boardId) {
  if (!isStructureBoard(boardId)) {
    throw Object.assign(new Error("בורד Monday אינו ברשימת הקריאה"), { status: 403 });
  }
  return String(boardId);
}

// הקריאה עצמה, אחרי שהמזהים נבדקו.
async function readStructure(ids) {
  let data;
  let basic = false;
  try {
    data = await request(assertReadOnly(structureQuery(STRUCTURE_FULL)), { ids });
  } catch (error) {
    if (!/field|argument|cannot query|parse/i.test(error?.message || "")) throw error;
    basic = true;
    data = await request(assertReadOnly(structureQuery(STRUCTURE_BASIC)), { ids });
  }
  // הגנה נוספת: רק בורדים שביקשנו נשמרים בתוצאה.
  const boards = (data?.boards || []).filter((b) => ids.includes(String(b.id)));
  return { boards, basic, apiVersion: API_VERSION };
}

export async function getBoardsStructure(boardIds) {
  // כל מזהה נבדק מול רשימת הקריאה לפני שיוצאת בקשה כלשהי.
  const ids = boardIds.map(assertStructureBoard);
  if (!ids.length) throw Object.assign(new Error("לא נבחר בורד"), { status: 400 });
  return readStructure(ids);
}

// בורד לפי מזהה ידני (27.12). שלבים:
// 1. מזהה שאינו מספר, או בורד שאסור לקרוא — נדחה לפני שיוצאת בקשה.
// 2. נקראים רק השם, המצב וסביבת העבודה.
// 3. המבנה המלא נקרא רק אם השם כולל test_sync. אחרת מוחזר רק השם, כדי לדעת איזה בורד זה.
const BOARD_HEADER = `query ($ids: [ID!]) { boards(ids: $ids, state: all) { id name state board_kind workspace_id } }`;

export async function getBoardStructureById(boardId) {
  const id = String(boardId ?? "");
  if (!/^\d{1,20}$/.test(id)) throw Object.assign(new Error("מזהה בורד לא תקין"), { status: 400 });
  if (NEVER_READ_BOARDS.includes(id)) throw Object.assign(new Error("את הבורד הזה אסור לקרוא"), { status: 403 });
  const head = await request(assertReadOnly(BOARD_HEADER), { ids: [id] });
  const header = (head?.boards || []).find((b) => String(b.id) === id) || null;
  if (!header) return { found: false, refused: false, header: null, structure: null, basic: false, apiVersion: API_VERSION };
  if (!isTestSyncName(header.name)) return { found: true, refused: true, header, structure: null, basic: false, apiVersion: API_VERSION };
  const { boards, basic, apiVersion } = await readStructure([id]);
  return { found: Boolean(boards[0]), refused: false, header, structure: boards[0] || null, basic, apiVersion };
}

// ── דוח צל: פריטי בורד test_sync, קריאה בלבד. ──
// רק העמודות שהסנכרון משתמש בהן נקראות (למשל לא פרטי בנק וקבצים). הבורד נבדק מול רשימת הקריאה של test_sync.
const COLUMN_ID = /^[a-z0-9_]{1,64}$/i;
// עמודת קישור לבורד אחר: גם מזהי הפריטים המקושרים ושמותיהם (ב-API הזה הטקסט שלה ריק).
const RELATION_FIELDS = "... on BoardRelationValue { linked_item_ids display_value }";
const shadowItemsQuery = (extra) => `query ($board: ID!, $cursor: String, $cols: [String!]) {
  boards(ids: [$board]) {
    items_page(limit: ${PAGE_SIZE}, cursor: $cursor) {
      cursor
      items { id name group { id title } column_values(ids: $cols) { id type text value ${extra} } }
    }
  }
}`;

async function readShadowPages(query, vars) {
  const items = [];
  let cursor = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await request(query, { ...vars, cursor });
    const result = data?.boards?.[0]?.items_page;
    if (!result) break;
    items.push(...(result.items || []));
    cursor = result.cursor;
    if (!cursor) break;
  }
  return { items, truncated: !!cursor };
}

export async function listShadowItems(boardId, columnIds) {
  const board = assertStructureBoard(boardId);
  const cols = (columnIds || []).map(String);
  if (!cols.length || !cols.every((c) => COLUMN_ID.test(c))) {
    throw Object.assign(new Error("רשימת עמודות לא תקינה"), { status: 400 });
  }
  try {
    return await readShadowPages(assertReadOnly(shadowItemsQuery(RELATION_FIELDS)), { board, cols });
  } catch (error) {
    // אם ה-API לא מכיר את שדות הקישור — קוראים בלעדיהם, והקישור נקרא מהערך הגולמי.
    if (!/field|fragment|type|cannot query|parse/i.test(error?.message || "")) throw error;
    return { ...(await readShadowPages(assertReadOnly(shadowItemsQuery("")), { board, cols })), basic: true };
  }
}

// ── סנכרון של פריטים בודדים (בשמירה): הפריטים לפי מזהה, באותה צורה כמו listShadowItems. קריאה בלבד. ──
// הבורד נבדק מול רשימת הקריאה, ופריט שחוזר מבורד אחר לא נכלל.
// שלב 2, כלל 4 (החלטה 3): רק פריט פעיל. פריט בארכיון או שנמחק לא נכלל — הסנכרון לא כותב אליו, כמו בקריאת הבורד
// (items_page מחזיר פריטים פעילים בלבד), והרשומה מסומנת לטיפול עד שמשחזרים אותו.
const ITEM_IDS_MAX = 100;
const itemsByIdsQuery = (extra) => `query ($ids: [ID!], $cols: [String!]) {
  items(ids: $ids, limit: ${ITEM_IDS_MAX}) { id name state board { id } group { id title } column_values(ids: $cols) { id type text value ${extra} } }
}`;
const activeItem = (i) => !i?.state || i.state === "active";

// יומן הפעילות: אילו פריטים השתנו בבורדים מאז from (ISO, UTC). קריאה אחת לכל הבורדים, קריאה בלבד.
// מחזיר לכל בורד את מזהי הפריטים, ואילו בורדים הגיעו למגבלה (limit) — שם אי אפשר לדעת שלא פוספס שינוי.
// withMe: גם המשתמש של המפתח, כדי לדלג על ההד של הכתיבה שלנו.
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
export function activityItemIds(data) {
  let d = data;
  if (typeof d === "string") {
    try {
      d = JSON.parse(d);
    } catch {
      return [];
    }
  }
  const raw = [d?.pulse_id, d?.item_id, ...(Array.isArray(d?.pulse_ids) ? d.pulse_ids : [])];
  return [...new Set(raw.map((v) => String(v ?? "")).filter((v) => /^\d{1,20}$/.test(v)))];
}

export async function listChangedItems(boardIds, fromIso, { limit = 500, withMe = false } = {}) {
  const ids = boardIds.map(assertStructureBoard);
  if (!ids.length) throw Object.assign(new Error("לא נבחר בורד"), { status: 400 });
  if (!ISO_UTC.test(String(fromIso))) throw Object.assign(new Error("זמן התחלה לא תקין"), { status: 400 });
  const n = Number(limit);
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw Object.assign(new Error("מגבלה לא תקינה"), { status: 400 });
  const query = `query ($ids: [ID!]) { ${withMe ? "me { id } " : ""}boards(ids: $ids) { id activity_logs(from: "${fromIso}", limit: ${n}) { event entity data user_id } } }`;
  const data = await request(assertReadOnly(query), { ids });
  const me = withMe ? String(data?.me?.id ?? "") : "";
  const byBoard = new Map(ids.map((id) => [id, new Set()]));
  const truncated = new Set();
  let events = 0;
  for (const b of data?.boards || []) {
    const id = String(b?.id ?? "");
    if (!byBoard.has(id)) continue;
    const logs = Array.isArray(b.activity_logs) ? b.activity_logs : [];
    if (logs.length >= n) truncated.add(id);
    for (const log of logs) {
      if (me && String(log?.user_id ?? "") === me) continue;
      events += 1;
      const items = activityItemIds(log?.data);
      for (const item of items) byBoard.get(id).add(item);
      // מבנה השדה data לא מתועד. אירוע של פריט שלא הצלחנו לקרוא ממנו מזהה — קוראים את הבורד כולו, כדי לא לפספס.
      if (!items.length && String(log?.entity ?? "") === "pulse") truncated.add(id);
    }
  }
  return { byBoard, truncated, events };
}

export async function listShadowItemsByIds(boardId, itemIds, columnIds) {
  const board = assertStructureBoard(boardId);
  const cols = (columnIds || []).map(String);
  if (!cols.length || !cols.every((c) => COLUMN_ID.test(c))) {
    throw Object.assign(new Error("רשימת עמודות לא תקינה"), { status: 400 });
  }
  const ids = [...new Set((itemIds || []).map(String))];
  if (!ids.every((id) => /^\d{1,20}$/.test(id)) || ids.length > ITEM_IDS_MAX) throw Object.assign(new Error("מזהי פריטים לא תקינים"), { status: 400 });
  if (!ids.length) return { items: [], truncated: false };
  const run = async (extra) => {
    const data = await request(assertReadOnly(itemsByIdsQuery(extra)), { ids, cols });
    // רק פריטים מהבורד שביקשנו. השדה board לא חוזר בתוצאה, כמו ב-listShadowItems.
    const items = (data?.items || []).filter((i) => String(i.board?.id ?? "") === board && activeItem(i)).map(({ board: _b, state: _s, ...rest }) => rest);
    return { items, truncated: false };
  };
  try {
    return await run(RELATION_FIELDS);
  } catch (error) {
    if (!/field|fragment|type|cannot query|parse/i.test(error?.message || "")) throw error;
    return { ...(await run("")), basic: true };
  }
}

// מבנה בורדים מזיכרון קצר (תוויות לסנכרון), כדי לא לקרוא אותו בכל שמירה. ttlMs: 0 — תמיד קריאה חדשה.
const structureCache = new Map();
export async function getBoardsStructureCached(boardIds, ttlMs) {
  const key = [...boardIds].map(String).sort().join(",");
  const hit = structureCache.get(key);
  if (ttlMs > 0 && hit && Date.now() - hit.at < ttlMs) return hit.value;
  const value = await getBoardsStructure(boardIds);
  if (ttlMs > 0) structureCache.set(key, { at: Date.now(), value });
  return value;
}

// כל פריטי הבורד, בעמודים — כל פריט עם ערכי העמודות שלו כטקסט.
export async function listBoardItems(boardId) {
  const board = assertBoard(boardId);
  const items = [];
  let cursor = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await request(
      `query ($board: ID!, $cursor: String) {
        boards(ids: [$board]) {
          items_page(limit: ${PAGE_SIZE}, cursor: $cursor) {
            cursor
            items { id name column_values { id text } }
          }
        }
      }`,
      { board, cursor }
    );
    const result = data?.boards?.[0]?.items_page;
    if (!result) break;
    items.push(...(result.items || []));
    cursor = result.cursor;
    if (!cursor) break;
  }
  return items;
}

// labels: תווית סטטוס / dropdown שעוד לא קיימת בבורד נוספת לעמודה (create_labels_if_missing).
export async function createBoardItem(boardId, itemName, columnValues = {}, { groupId, createLabels = false } = {}) {
  const board = assertBoard(boardId);
  const group = groupId ? ", group_id: $group" : "";
  const data = await request(
    `mutation ($board: ID!, $name: String!, $values: JSON!${groupId ? ", $group: String!" : ""}) {
      create_item(board_id: $board, item_name: $name, column_values: $values${group}${createLabels ? ", create_labels_if_missing: true" : ""}) { id }
    }`,
    { board, name: itemName, values: JSON.stringify(columnValues), ...(groupId ? { group: groupId } : {}) }
  );
  return String(data.create_item.id);
}

export async function updateBoardItem(boardId, itemId, columnValues = {}, { createLabels = false } = {}) {
  const board = assertBoard(boardId);
  const data = await request(
    `mutation ($board: ID!, $item: ID!, $values: JSON!) {
      change_multiple_column_values(board_id: $board, item_id: $item, column_values: $values${createLabels ? ", create_labels_if_missing: true" : ""}) { id }
    }`,
    { board, item: String(itemId), values: JSON.stringify(columnValues) }
  );
  return String(data.change_multiple_column_values.id);
}

// מבנה הבורד: עמודות (מזהה, כותרת, סוג) וקבוצות (מזהה, כותרת).
export async function getBoardMeta(boardId) {
  const board = assertBoard(boardId);
  const data = await request(
    `query ($board: ID!) {
      boards(ids: [$board]) { columns { id title type settings_str } groups { id title } }
    }`,
    { board }
  );
  const meta = data?.boards?.[0];
  if (!meta) throw new Error("הבורד לא נמצא במאנדי");
  return { columns: meta.columns || [], groups: meta.groups || [] };
}

// כל פריטי הבורד, כולל הקבוצה וערך העמודה המלא (value) — לסנכרון הפניות.
// בעמודת «קישור לבורד» (רשימת המרצים) text ו-value ריקים ב-API — השמות והמזהים מגיעים מ-BoardRelationValue.
export async function listBoardItemsFull(boardId) {
  const board = assertBoard(boardId);
  const items = [];
  let cursor = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await request(
      `query ($board: ID!, $cursor: String) {
        boards(ids: [$board]) {
          items_page(limit: ${PAGE_SIZE}, cursor: $cursor) {
            cursor
            items { id name group { id title } column_values { id text value ... on BoardRelationValue { display_value linked_item_ids } } }
          }
        }
      }`,
      { board, cursor }
    );
    const result = data?.boards?.[0]?.items_page;
    if (!result) break;
    items.push(...(result.items || []));
    cursor = result.cursor;
    if (!cursor) break;
  }
  return items;
}

// כל פריטי הבורד עם העדכונים האחרונים של כל פריט — לזיהוי כפילויות בבורד המשובים.
export async function listBoardItemsWithUpdates(boardId, updatesLimit = 5) {
  const board = assertBoard(boardId);
  const items = [];
  let cursor = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await request(
      `query ($board: ID!, $cursor: String) {
        boards(ids: [$board]) {
          items_page(limit: 50, cursor: $cursor) {
            cursor
            items { id name created_at group { id title } column_values { id text value } updates(limit: ${Math.min(20, Math.max(1, updatesLimit | 0))}) { text_body } }
          }
        }
      }`,
      { board, cursor }
    );
    const result = data?.boards?.[0]?.items_page;
    if (!result) break;
    items.push(...(result.items || []));
    cursor = result.cursor;
    if (!cursor) break;
  }
  return items;
}

// מחיקת פריט — רק אחרי שווידאנו שהוא שייך לבורד המבוקש. במאנדי פריט שנמחק עובר לסל המחזור (אפשר לשחזר 30 יום).
export async function deleteBoardItem(boardId, itemId) {
  const item = await getBoardItem(boardId, itemId);
  if (!item) throw new Error("הפריט לא נמצא בבורד");
  await request(`mutation ($item: ID!) { delete_item(item_id: $item) { id } }`, { item: String(itemId) });
}

// פריט אחד, רק אם הוא שייך לבורד המבוקש (לא מאמינים למזהה הבורד שהגיע מבחוץ).
export async function getBoardItem(boardId, itemId) {
  const board = assertBoard(boardId);
  const data = await request(
    `query ($item: ID!) {
      items(ids: [$item]) { id name board { id } group { id title } column_values { id text value ... on BoardRelationValue { display_value linked_item_ids } } }
    }`,
    { item: String(itemId) }
  );
  const item = data?.items?.[0];
  return item && String(item.board?.id) === board ? item : null;
}

export async function moveItemToGroup(boardId, itemId, groupId) {
  assertBoard(boardId);
  await request(
    `mutation ($item: ID!, $group: String!) { move_item_to_group(item_id: $item, group_id: $group) { id } }`,
    { item: String(itemId), group: String(groupId) }
  );
}

// עדכון (תגובה) על פריט — כך מי שעובד במאנדי רואה למה שינוי לא נקלט במערכת.
export async function postItemUpdate(boardId, itemId, body) {
  assertBoard(boardId);
  await request(`mutation ($item: ID!, $body: String!) { create_update(item_id: $item, body: $body) { id } }`, { item: String(itemId), body });
}

// העלאת קובץ לעמודת קבצים של פריט (נקודת הקצה /v2/file של Monday, multipart).
export async function addFileToColumn(boardId, itemId, columnId, file, fileName) {
  assertBoard(boardId);
  const item = String(itemId);
  if (!/^\d+$/.test(item)) throw new Error("מזהה פריט לא תקין");
  const form = new FormData();
  // כך מתועד ב-Monday: הקובץ נשלח בשדה variables[file], ושאר הערכים כתובים בשאילתה עצמה.
  form.append("query", `mutation ($file: File!) { add_file_to_column(item_id: ${item}, column_id: ${JSON.stringify(String(columnId))}, file: $file) { id } }`);
  form.append("variables[file]", file, fileName || "file");
  const res = await fetch(`${API_URL}/file`, { method: "POST", headers: { Authorization: token(), "API-Version": API_VERSION }, body: form });
  const json = await res.json().catch(() => ({}));
  const message = json?.errors?.[0]?.message || json?.error_message;
  if (!res.ok || message) throw new Error(message || `העלאת הקובץ למאנדי נכשלה (${res.status})`);
  return String(json?.data?.add_file_to_column?.id || "");
}

// הטקסטים של העדכונים האחרונים על פריט (החדש ראשון).
export async function itemUpdateTexts(itemId, limit = 10) {
  const data = await request(`query ($item: ID!) { items(ids: [$item]) { updates(limit: ${Math.min(50, Math.max(1, limit | 0))}) { text_body } } }`, { item: String(itemId) });
  return (data?.items?.[0]?.updates || []).map((u) => u?.text_body || "");
}

// הטקסט של העדכון האחרון על פריט (או null).
export async function latestItemUpdate(itemId) {
  const data = await request(`query ($item: ID!) { items(ids: [$item]) { updates(limit: 1) { text_body } } }`, { item: String(itemId) });
  return data?.items?.[0]?.updates?.[0]?.text_body || null;
}

export async function listWebhooks(boardId) {
  const board = assertBoard(boardId);
  const data = await request(`query ($board: ID!) { webhooks(board_id: $board) { id event } }`, { board });
  return data?.webhooks || [];
}

export async function createWebhook(boardId, url, event) {
  const board = assertBoard(boardId);
  const data = await request(
    `mutation ($board: ID!, $url: String!, $event: WebhookEventType!) { create_webhook(board_id: $board, url: $url, event: $event) { id } }`,
    { board, url, event }
  );
  return String(data?.create_webhook?.id || "");
}

export async function deleteWebhook(id) {
  await request(`mutation ($id: ID!) { delete_webhook(id: $id) { id } }`, { id: String(id) });
}

// מפתח קבוע לכתובת ה-webhook, נגזר מהמפתח של Monday (HMAC) — אין צורך בסוד נוסף.
export async function webhookKey() {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(token()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode("restart-monday-webhook")));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
// ── שלב הקישור הראשוני: כתיבה לעמודת base44 בלבד, בבורדי test_sync שנפתחו לכתיבה. ──
// הבורד והעמודה נבדקים מול רשימה סגורה (link/config) לפני שיוצאת בקשה. השאילתה קבועה; משתנים רק הערכים.
const LINK_MUTATION = `mutation ($board: ID!, $item: ID!, $column: String!, $value: JSON!) {
  change_column_value(board_id: $board, item_id: $item, column_id: $column, value: $value) { id }
}`;

export async function writeLinkColumn(boardId, itemId, columnId, link) {
  if (!isLinkTarget(boardId, columnId)) throw Object.assign(new Error("אסור לכתוב לבורד או לעמודה האלה"), { status: 403 });
  const item = String(itemId ?? "");
  if (!/^\d{1,20}$/.test(item)) throw Object.assign(new Error("מזהה פריט לא תקין"), { status: 400 });
  const value = { url: String(link?.url ?? ""), text: String(link?.text ?? "") };
  if (!/^https:\/\/[^\s]+$/.test(value.url)) throw Object.assign(new Error("כתובת קישור לא תקינה"), { status: 400 });
  const data = await request(LINK_MUTATION, { board: String(boardId), item, column: String(columnId), value: JSON.stringify(value) });
  const written = String(data?.change_column_value?.id ?? "");
  if (written !== item) throw new Error("Monday לא אישר את הכתיבה");
  return written;
}

// ── שלב הדחיפה מ-Base44 ל-Monday: עדכון פריט קיים ויצירת פריט, בבורדי test_sync שנפתחו לדחיפה. ──
// כל עמודה נבדקת מול רשימה סגורה (push/config) לפני שיוצאת בקשה. השאילתות קבועות; משתנים רק הערכים.
// create_labels_if_missing: false — תווית שלא קיימת לא נוצרת (כלל 9).
const PUSH_UPDATE = `mutation ($board: ID!, $item: ID!, $values: JSON!) {
  change_multiple_column_values(board_id: $board, item_id: $item, column_values: $values, create_labels_if_missing: false) { id }
}`;
const PUSH_CREATE = `mutation ($board: ID!, $group: String!, $name: String!, $values: JSON!) {
  create_item(board_id: $board, group_id: $group, item_name: $name, column_values: $values, create_labels_if_missing: false) { id }
}`;

function pushBoard(boardId, columnIds) {
  if (!isPushTarget(boardId, columnIds)) throw Object.assign(new Error("אסור לכתוב לבורד או לעמודות האלה"), { status: 403 });
  return MONDAY_PUSH.boards.find((b) => b.boardId === String(boardId));
}

// ערך בעמודת base44 (אם נשלח) חייב להיות קישור https.
function assertLinkValue(board, values) {
  const link = values[board.linkColumn];
  if (link === undefined) return;
  if (!/^https:\/\/[^\s]+$/.test(String(link?.url ?? ""))) throw Object.assign(new Error("כתובת קישור לא תקינה"), { status: 400 });
}

// שלב 2, פריט לא מקושר (החלטה 18): רק "סטטוס סנכרון" ← label. שום עמודה אחרת לא נכתבת.
export async function pushStatusItem(boardId, itemId, label) {
  const target = MONDAY_PUSH.boards.find((b) => b.enabled && b.boardId === String(boardId ?? ""));
  if (!target?.statusColumn) throw Object.assign(new Error("לבורד הזה אין עמודת סטטוס סנכרון"), { status: 403 });
  const values = { [target.statusColumn]: { label: String(label ?? "") } };
  const board = pushBoard(boardId, Object.keys(values));
  const item = String(itemId ?? "");
  if (!/^\d{1,20}$/.test(item)) throw Object.assign(new Error("מזהה פריט לא תקין"), { status: 400 });
  if (!label) throw Object.assign(new Error("חסרה תווית"), { status: 400 });
  const data = await request(PUSH_UPDATE, { board: board.boardId, item, values: JSON.stringify(values) });
  const written = String(data?.change_multiple_column_values?.id ?? "");
  if (written !== item) throw new Error("Monday לא אישר את הכתיבה");
  return written;
}

// שלב 2, כפילות (החלטה 2): ניתוק העתק של פריט מקושר. רק שתי עמודות: עמודת base44 מתרוקנת (null — לפי התיעוד של
// עמודת link), ו"סטטוס סנכרון" ← statusLabel (אם נשלח ויש לבורד עמודה כזו). שום עמודה אחרת לא נכתבת.
export async function pushUnlinkItem(boardId, itemId, statusLabel = null) {
  const target = MONDAY_PUSH.boards.find((b) => b.enabled && b.boardId === String(boardId ?? ""));
  if (!target) throw Object.assign(new Error("אסור לכתוב לבורד הזה"), { status: 403 });
  const values = { [target.linkColumn]: null, ...(statusLabel && target.statusColumn ? { [target.statusColumn]: { label: String(statusLabel) } } : {}) };
  const board = pushBoard(boardId, Object.keys(values));
  const item = String(itemId ?? "");
  if (!/^\d{1,20}$/.test(item)) throw Object.assign(new Error("מזהה פריט לא תקין"), { status: 400 });
  const data = await request(PUSH_UPDATE, { board: board.boardId, item, values: JSON.stringify(values) });
  const written = String(data?.change_multiple_column_values?.id ?? "");
  if (written !== item) throw new Error("Monday לא אישר את הכתיבה");
  return written;
}

export async function pushUpdateItem(boardId, itemId, values) {
  const board = pushBoard(boardId, Object.keys(values || {}));
  const item = String(itemId ?? "");
  if (!/^\d{1,20}$/.test(item)) throw Object.assign(new Error("מזהה פריט לא תקין"), { status: 400 });
  // בעדכון לא נוגעים בעמודת base44: היא נכתבה בשלב הקישור.
  if (board.linkColumn in values) throw Object.assign(new Error("בעדכון לא כותבים לעמודת base44"), { status: 400 });
  const data = await request(PUSH_UPDATE, { board: board.boardId, item, values: JSON.stringify(values) });
  const written = String(data?.change_multiple_column_values?.id ?? "");
  if (written !== item) throw new Error("Monday לא אישר את הכתיבה");
  return written;
}

// העברת פריט קיים לקבוצה אחרת באותו בורד (moveByStatus). למוטציה אין מזהה בורד, ולכן קודם בודקים שהפריט
// באמת בבורד הזה ובאחת הקבוצות שבהגדרות — ורק אז מעבירים, ורק לקבוצה שבהגדרות.
const ITEM_PLACE = `query ($ids: [ID!]) { items(ids: $ids) { id board { id } group { id } } }`;
const PUSH_MOVE = `mutation ($item: ID!, $group: String!) { move_item_to_group(item_id: $item, group_id: $group) { id } }`;
export async function pushMoveItem(boardId, itemId, groupId) {
  const board = MONDAY_PUSH.boards.find((b) => b.enabled && b.boardId === String(boardId ?? ""));
  if (!board?.moveByStatus) throw Object.assign(new Error("העברת קבוצות לא מופעלת בבורד הזה"), { status: 403 });
  const item = String(itemId ?? "");
  if (!/^\d{1,20}$/.test(item)) throw Object.assign(new Error("מזהה פריט לא תקין"), { status: 400 });
  const groups = pushGroups(board);
  const group = String(groupId ?? "");
  if (!groups.includes(group)) throw Object.assign(new Error("קבוצה לא מורשית"), { status: 403 });
  const place = (await request(ITEM_PLACE, { ids: [item] }))?.items?.[0];
  if (String(place?.board?.id ?? "") !== board.boardId) throw Object.assign(new Error("הפריט לא נמצא בבורד הזה"), { status: 403 });
  const from = String(place.group?.id ?? "");
  if (from === group) return item;
  if (!groups.includes(from)) throw Object.assign(new Error("הפריט בקבוצה שהסנכרון לא מעביר ממנה"), { status: 403 });
  const data = await request(PUSH_MOVE, { item, group });
  if (String(data?.move_item_to_group?.id ?? "") !== item) throw new Error("Monday לא אישר את ההעברה");
  return item;
}

export async function pushCreateItem(boardId, groupId, name, values) {
  const board = pushBoard(boardId, ["name", ...Object.keys(values || {})]);
  if (!pushGroups(board).includes(String(groupId))) throw Object.assign(new Error("קבוצה לא מורשית"), { status: 403 });
  const itemName = String(name ?? "").trim();
  if (!itemName || itemName.length > 255) throw Object.assign(new Error("שם פריט לא תקין"), { status: 400 });
  // פריט חדש נוצר תמיד עם עמודת base44, כדי שכתיבה חוזרת תזהה אותו ולא תיצור אותו שוב.
  if (!(board.linkColumn in values)) throw Object.assign(new Error("פריט חדש חייב קישור ל-Base44"), { status: 400 });
  assertLinkValue(board, values);
  const data = await request(PUSH_CREATE, { board: board.boardId, group: String(groupId), name: itemName, values: JSON.stringify(values) });
  const id = String(data?.create_item?.id ?? "");
  if (!/^\d{1,20}$/.test(id)) throw new Error("Monday לא החזיר מזהה לפריט החדש");
  return id;
}
