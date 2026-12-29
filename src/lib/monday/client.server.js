// שכבת השרת היחידה שמדברת עם Monday API.
// המפתח נקרא מהסוד MondayApi, וכל בקשה נבדקת מול רשימת הבורדים המורשית לפני שהיא יוצאת.
import { secrets } from "base44:runtime";
import { isAllowedBoard } from "@/lib/monday/boards";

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