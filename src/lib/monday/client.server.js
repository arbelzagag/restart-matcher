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

// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// קריאה בלבד: יוצאת רק שאילתת query. טקסט שאינו מתחיל ב-query או שמופיעה בו המילה mutation נדחה לפני שהוא יוצא.
export function assertReadOnly(query) {
  const text = String(query ?? "");
  if (!/^\s*query\b/.test(text) || /mutation/i.test(text)) {
    throw Object.assign(new Error("רק שאילתת קריאה מותרת מול Monday"), { status: 400 });
  }
  return text;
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

export async function getBoardsStructure(boardIds) {
  // כל מזהה נבדק מול הרשימה המורשית לפני שיוצאת בקשה כלשהי.
  const ids = boardIds.map(assertBoard);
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

// תוכן בורד אחד (משמש לבורדי ה-Subitems בלבד): כל הפריטים בעמודים — שם, תאריכים, פריט האב וערכי העמודות כטקסט.
// קריאה בלבד, אותה בדיקת רשימה מורשית ואותה בדיקת «רק query».
const CONTENT_FULL = `id name created_at updated_at parent_item { id name } column_values { id type text }`;
const CONTENT_BASIC = `id name column_values { id text }`;
const contentQuery = (fields) => `query ($board: ID!, $cursor: String) {
  boards(ids: [$board], state: all) { id items_page(limit: ${PAGE_SIZE}, cursor: $cursor) { cursor items { ${fields} } } }
}`;

export async function getBoardContent(boardId) {
  const board = assertBoard(boardId);
  const items = [];
  let fields = CONTENT_FULL;
  let cursor = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    let data;
    try {
      data = await request(assertReadOnly(contentQuery(fields)), { board, cursor });
    } catch (error) {
      // שדה שמאנדי דוחה (גרסת API) — מתחילים מחדש עם השדות הבסיסיים.
      if (fields === CONTENT_BASIC || page > 0 || !/field|argument|cannot query|parse/i.test(error?.message || "")) throw error;
      fields = CONTENT_BASIC;
      page -= 1;
      continue;
    }
    const found = (data?.boards || []).find((b) => String(b.id) === board);
    const result = found?.items_page;
    if (!result) break;
    items.push(...(result.items || []));
    cursor = result.cursor;
    if (!cursor) break;
  }
  return { items, basic: fields === CONTENT_BASIC, truncated: !!cursor };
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

export async function createBoardItem(boardId, itemName, columnValues = {}) {
  const board = assertBoard(boardId);
  const data = await request(
    `mutation ($board: ID!, $name: String!, $values: JSON!) {
      create_item(board_id: $board, item_name: $name, column_values: $values) { id }
    }`,
    { board, name: itemName, values: JSON.stringify(columnValues) }
  );
  return String(data.create_item.id);
}

export async function updateBoardItem(boardId, itemId, columnValues = {}) {
  const board = assertBoard(boardId);
  const data = await request(
    `mutation ($board: ID!, $item: ID!, $values: JSON!) {
      change_multiple_column_values(board_id: $board, item_id: $item, column_values: $values) { id }
    }`,
    { board, item: String(itemId), values: JSON.stringify(columnValues) }
  );
  return String(data.change_multiple_column_values.id);
}