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