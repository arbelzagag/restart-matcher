// Monday API בזיכרון: מחליף את fetch הגלובלי ועונה לשאילתות items_page / create_item / change_multiple_column_values.
// כל בקשה נרשמת ב-calls, כך שהבדיקה רואה בדיוק מה היה נשלח ל-Monday — בלי לצאת לרשת.
import { vi } from "vitest";

export function installFakeMonday({ boards = {}, failWith } = {}) {
  const calls = [];
  let nextItem = 9000;
  const state = Object.fromEntries(Object.entries(boards).map(([id, items]) => [id, items.map((i) => ({ ...i }))]));

  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

  const fetchMock = vi.fn(async (url, init = {}) => {
    if (url !== "https://api.monday.com/v2") throw new Error(`unexpected fetch to ${url}`);
    const { query, variables } = JSON.parse(init.body);
    calls.push({ query, variables, headers: init.headers });
    if (failWith) return reply({ errors: [{ message: failWith }] });

    if (query.includes("items_page")) {
      const items = state[variables.board] || [];
      return reply({ data: { boards: [{ items_page: { cursor: null, items } }] } });
    }
    if (query.includes("create_item")) {
      const id = String(nextItem++);
      (state[variables.board] ||= []).push({ id, name: variables.name, column_values: [] });
      return reply({ data: { create_item: { id } } });
    }
    if (query.includes("change_multiple_column_values")) {
      const exists = (state[variables.board] || []).some((i) => i.id === variables.item);
      if (!exists) return reply({ errors: [{ message: "Item not found in board" }] });
      return reply({ data: { change_multiple_column_values: { id: variables.item } } });
    }
    throw new Error(`unexpected Monday query: ${query}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock, state };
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
