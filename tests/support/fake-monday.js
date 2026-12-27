// Monday API בזיכרון: מחליף את fetch הגלובלי ועונה לשאילתות items_page / create_item / change_multiple_column_values.
// כל בקשה נרשמת ב-calls, כך שהבדיקה רואה בדיוק מה היה נשלח ל-Monday — בלי לצאת לרשת.
import { vi } from "vitest";

// meta: מבנה בורד (עמודות וקבוצות) לפי מזהה בורד · webhooks: רשימת webhooks קיימים.
export function installFakeMonday({ boards = {}, meta = {}, webhooks = [], failWith } = {}) {
  const calls = [];
  const updates = [];
  let nextItem = 9000;
  const hooks = webhooks.map((w) => ({ ...w }));
  const findItem = (id) => {
    for (const [board, items] of Object.entries(state)) {
      const item = items.find((i) => i.id === String(id));
      if (item) return { board, item };
    }
    return null;
  };
  const state = Object.fromEntries(Object.entries(boards).map(([id, items]) => [id, items.map((i) => ({ ...i }))]));

  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

  const uploads = [];
  const fetchMock = vi.fn(async (url, init = {}) => {
    // קבצים פרטיים של Base44 (קישור זמני) — מחזירים תוכן קטן.
    if (String(url).startsWith("https://files.example/")) return { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode("img").buffer };
    if (url === "https://api.monday.com/v2/file") {
      const form = init.body;
      const query = form.get("query");
      const file = form.get("variables[file]");
      if (failWith) return reply({ errors: [{ message: failWith }] });
      const [, item, column] = query.match(/item_id: (\d+), column_id: "([^"]+)"/) || [];
      uploads.push({ item, column, name: file?.name, size: file?.size });
      // הקובץ מופיע בעמודת הקבצים של הפריט, כמו במאנדי.
      const found = findItem(item);
      if (found) {
        const cells = (found.item.column_values ||= []);
        let cell = cells.find((c) => c.id === column);
        if (!cell) cells.push((cell = { id: column, text: "", value: JSON.stringify({ files: [] }) }));
        const v = JSON.parse(cell.value || "{}");
        cell.value = JSON.stringify({ files: [...(v.files || []), { name: file?.name }] });
      }
      return reply({ data: { add_file_to_column: { id: `asset${uploads.length}` } } });
    }
    if (url !== "https://api.monday.com/v2") throw new Error(`unexpected fetch to ${url}`);
    const { query, variables } = JSON.parse(init.body);
    calls.push({ query, variables, headers: init.headers });
    if (failWith) return reply({ errors: [{ message: failWith }] });

    if (query.includes("columns {") && query.includes("groups {")) {
      const m = meta[variables.board];
      return reply({ data: { boards: m ? [m] : [] } });
    }
    if (query.includes("move_item_to_group")) {
      const found = findItem(variables.item);
      if (!found) return reply({ errors: [{ message: "Item not found" }] });
      const group = (meta[found.board]?.groups || []).find((g) => g.id === variables.group);
      found.item.group = { id: variables.group, title: group?.title || "" };
      return reply({ data: { move_item_to_group: { id: variables.item } } });
    }
    if (query.includes("create_update")) {
      updates.push({ item: variables.item, body: variables.body });
      return reply({ data: { create_update: { id: "u1" } } });
    }
    if (query.includes("create_webhook")) {
      hooks.push({ id: String(hooks.length + 1), event: variables.event, url: variables.url });
      return reply({ data: { create_webhook: { id: String(hooks.length) } } });
    }
    if (query.includes("delete_webhook")) {
      const i = hooks.findIndex((h) => h.id === String(variables.id));
      if (i >= 0) hooks.splice(i, 1);
      return reply({ data: { delete_webhook: { id: variables.id } } });
    }
    if (query.includes("webhooks(")) return reply({ data: { webhooks: hooks.map(({ id, event }) => ({ id, event })) } });
    if (query.includes("items(ids") && query.includes("updates(")) {
      const texts = updates.filter((u) => u.item === String(variables.item)).map((u) => ({ text_body: u.body })).reverse();
      return reply({ data: { items: [{ updates: texts }] } });
    }
    if (query.includes("items(ids")) {
      const found = findItem(variables.item);
      return reply({ data: { items: found ? [{ ...found.item, board: { id: found.board } }] : [] } });
    }
    if (query.includes("delete_item")) {
      const found = findItem(variables.item);
      if (found) state[found.board].splice(state[found.board].indexOf(found.item), 1);
      return reply({ data: { delete_item: { id: variables.item } } });
    }
    if (query.includes("items_page")) {
      const withUpdates = (i) => ({ ...i, updates: updates.filter((u) => u.item === String(i.id)).map((u) => ({ text_body: u.body })).reverse() });
      const items = (state[variables.board] || []).map((i) => (query.includes("updates(") ? withUpdates(i) : i));
      return reply({ data: { boards: [{ items_page: { cursor: null, items } }] } });
    }
    if (query.includes("create_item")) {
      const id = String(nextItem++);
      const values = JSON.parse(variables.values || "{}");
      const group = (meta[variables.board]?.groups || []).find((g) => g.id === variables.group) || null;
      // הפריט מחזיר את הערכים שנכתבו בו, כמו במאנדי (value כ-JSON, ו-text כפי שמוצג).
      const shown = (v) => (typeof v === "string" ? v : v?.text ?? v?.label ?? (v?.labels || []).join(", ") ?? "");
      const cells = Object.entries(values).map(([cid, v]) => ({ id: cid, value: JSON.stringify(v), text: String(v?.rating ?? v?.date ?? shown(v)) }));
      (state[variables.board] ||= []).push({ id, name: variables.name, group, column_values: cells, written: values });
      return reply({ data: { create_item: { id } } });
    }
    if (query.includes("change_multiple_column_values")) {
      const item = (state[variables.board] || []).find((i) => i.id === variables.item);
      if (!item) return reply({ errors: [{ message: "Item not found in board" }] });
      item.written = JSON.parse(variables.values || "{}");
      return reply({ data: { change_multiple_column_values: { id: variables.item } } });
    }
    throw new Error(`unexpected Monday query: ${query}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock, state, updates, hooks, uploads };
}

// פריט בבורד המרצים, עם העמודות שהמערכת קוראת.
export const boardItem = (id, name, { email = "", phone = "", stage = "" } = {}) => ({
  id: String(id),
  name,
  column_values: [
    { id: "email_mm15yz7y", text: email },
    { id: "phonevwhqmkrh", text: phone },
    { id: "color_mm1ag645", text: stage },
  ],
});
