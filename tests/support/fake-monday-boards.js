// מאנדי בזיכרון לסנכרון של בורדי test_sync (src/lib/monday/sync). אין יציאה לרשת: fetch מוחלף, וכל שאילתה לא מוכרת נכשלת.
// בשונה מ-fake-monday.js: כאן כתיבה משנה את התאים כמו ב-Monday האמיתי, כך שאפשר לסנכרן פעמיים ולבדוק שלא נכתב כלום בפעם השנייה.
// מבנה הבורדים נבנה מההגדרות של הסנכרון עצמו (העמודות וסוגיהן), ולכן לא צריך לתחזק אותו כאן.
import { vi } from "vitest";
import { MONDAY_PUSH, pushGroups, pushTarget } from "@/lib/monday/push/config";
import { SYNC_SPECS } from "@/lib/monday/sync/run.server";
import { MONDAY_SYNC_STATUS } from "@/lib/monday/sync/config";
import { labelOf, valuesOf } from "@/lib/enum-labels";

export const ORIGIN = "https://app.example.test";
export const KEY_USER = "777";
export const boardIdOf = (key) => pushTarget(key).boardId;
export const linkTo = (key, recordId) => `${ORIGIN}/${pushTarget(key).route}/${recordId}`;
export const colOf = (key, field) => SYNC_SPECS[key].fields.find((f) => f.field === field).col;

const enumLabels = (name) => valuesOf(name).map((v) => labelOf(name, v));
// התוויות בעמודות סטטוס / dropdown, לפי שם השדה.
const LABELS = {
  lecturer_stage: ["מוכן", "מחכה לקליטת מרצים", "עובדים על מצגת + הרחבת הרצאה", "לא פעיל"],
  sales_status: ["ליד חדש", "בירור והתאמה", "ממתין לפרטים מהלקוח", "החלטת לקוח", "תיאומים וסגירה", "נסגר הפסד", "נסגר ניצחון", "קשרים והזדמנות בעתיד"],
  operational_status: ["ממתין", "Match", "נסגר", "התקיימה", "לא התקיימה", "בוטל"],
  account_category: enumLabels("account_category"),
  industry: enumLabels("industry"),
  job_title: enumLabels("job_title"),
  contact_status: enumLabels("contact_status"),
  attendees_range: ["לא נקבע", ...enumLabels("attendees_range")],
  lead_source: enumLabels("lead_source"),
  loss_reason: enumLabels("loss_reason"),
  is_volunteer: ["בהתנדבות", "בתשלום"],
  is_accessible: ["נגיש", "לא נגיש"],
  invitation_sent: ["v"],
  paying: ["משלם", "לא משלם"],
  project: ["עצמאי ריסטארט"],
  values: ["חוסן", "תקווה"],
};
const settingsOf = (labels) => JSON.stringify({ labels: Object.fromEntries(labels.map((l, i) => [String(i + 1), l])) });

function structureOf(board) {
  const byCol = new Map(SYNC_SPECS[board.key].fields.map((f) => [f.col, f]));
  const columns = board.columns.filter((c) => c !== "name").map((id) => {
    if (id === board.linkColumn) return { id, title: "base44", type: "link", settings_str: "{}", archived: false };
    const f = byCol.get(id);
    return { id, title: f.label, type: f.type, settings_str: LABELS[f.field] ? settingsOf(LABELS[f.field]) : "{}", archived: false };
  });
  columns.push({ id: board.statusColumn, title: "סטטוס סנכרון", type: "status", settings_str: settingsOf(Object.values(MONDAY_SYNC_STATUS.labels)), archived: false });
  return { id: board.boardId, name: `${board.key} test_sync`, state: "active", columns, groups: pushGroups(board).map((id) => ({ id, title: id, archived: false, deleted: false })) };
}

export function installMondayBoards() {
  const boards = new Map(MONDAY_PUSH.boards.map((b) => [b.boardId, { config: b, structure: structureOf(b), items: [] }]));
  const calls = [];
  const logs = [];
  const failures = [];
  const delays = [];
  let nextId = 5000;
  const all = () => [...boards.values()].flatMap((b) => b.items);
  const find = (id) => all().find((i) => i.id === String(id) && i.state === "active");
  const nameOfItem = (id) => find(id)?.name || "";

  // ערך כפי שנשלח ← תא כפי ש-Monday מחזיר אותו.
  function cellOf(type, v) {
    const json = (x) => JSON.stringify(x);
    if (v === null || v === "") return { text: "", value: null };
    switch (type) {
      case "link": return { text: `${v.text} - ${v.url}`, value: json(v) };
      case "email": return { text: v.text, value: json(v) };
      // Monday שומר טלפון בלי "+".
      case "phone": { const phone = String(v.phone).replace(/^\+/, ""); return { text: phone, value: json({ ...v, phone }) }; }
      case "status": return { text: v.label, value: json({ index: 1 }) };
      case "dropdown": return { text: v.labels.join(", "), value: json({}) };
      case "long_text": return { text: v.text, value: json(v) };
      case "date": return { text: [v.date, v.time].filter(Boolean).join(" "), value: json(v) };
      case "location": return { text: v.address, value: json(v) };
      case "board_relation": return { text: null, value: null, linked_item_ids: v.item_ids.map(String), display_value: v.item_ids.map(nameOfItem).join(", ") };
      default: return { text: String(v), value: json(String(v)) };
    }
  }
  function write(board, item, values) {
    for (const [id, v] of Object.entries(values)) {
      if (id === "name") { item.name = v; continue; }
      const column = board.structure.columns.find((c) => c.id === id);
      if (!column) throw new Error(`Column not found: ${id}`);
      if (column.type === "status" && v?.label && !JSON.parse(column.settings_str).labels) throw new Error("no labels");
      if (column.type === "status" && v?.label && !Object.values(JSON.parse(column.settings_str).labels).includes(v.label)) throw new Error(`This status label doesn't exist: ${v.label}`);
      item.cells[id] = cellOf(column.type, v);
    }
  }
  const out = (board, item, cols) => ({
    id: item.id, name: item.name, state: item.state, board: { id: board.config.boardId },
    group: { id: item.group, title: item.group },
    column_values: board.structure.columns.filter((c) => !cols || cols.includes(c.id)).map((c) => ({ id: c.id, type: c.type, text: "", value: null, ...(item.cells[c.id] || {}) })),
  });
  const boardOfItem = (id) => [...boards.values()].find((b) => b.items.some((i) => i.id === String(id)));

  function answer(query, v) {
    if (query.includes("activity_logs")) return { me: { id: KEY_USER }, boards: v.ids.map((id) => ({ id, activity_logs: logs.filter((l) => l.board === id).map(({ board: _b, ...l }) => l) })) };
    if (query.includes("me { id name }")) return { me: { id: KEY_USER, name: "sync" } };
    if (query.includes("settings_str")) return { boards: v.ids.map((id) => boards.get(id)?.structure).filter(Boolean) };
    if (query.includes("items_page")) {
      const b = boards.get(v.board);
      return { boards: [{ items_page: { cursor: null, items: b.items.filter((i) => i.state === "active").map((i) => out(b, i, v.cols)) } }] };
    }
    if (query.includes("items(ids: $ids")) return { items: v.ids.flatMap((id) => { const b = boardOfItem(id); return b ? [out(b, b.items.find((i) => i.id === id), v.cols)] : []; }) };
    if (query.includes("change_multiple_column_values")) {
      const b = boards.get(v.board);
      const item = b.items.find((i) => i.id === v.item);
      if (!item) throw new Error("Item not found in board");
      write(b, item, JSON.parse(v.values));
      return { change_multiple_column_values: { id: item.id } };
    }
    if (query.includes("change_column_value")) {
      const b = boards.get(v.board);
      const item = b.items.find((i) => i.id === v.item);
      write(b, item, { [v.column]: JSON.parse(v.value) });
      return { change_column_value: { id: item.id } };
    }
    if (query.includes("create_item")) {
      const b = boards.get(v.board);
      const item = { id: String(nextId++), name: v.name, group: v.group, state: "active", cells: {} };
      write(b, item, JSON.parse(v.values));
      b.items.push(item);
      return { create_item: { id: item.id } };
    }
    if (query.includes("move_item_to_group")) { find(v.item).group = v.group; return { move_item_to_group: { id: v.item } }; }
    throw new Error(`unexpected Monday query: ${query}`);
  }

  vi.stubGlobal("fetch", vi.fn(async (url, init) => {
    if (url !== "https://api.monday.com/v2") throw new Error(`unexpected fetch to ${url}`);
    const { query, variables } = JSON.parse(init.body);
    calls.push({ query, variables });
    const wait = delays.findIndex((d) => d.when(query, variables));
    if (wait >= 0) await new Promise((r) => setTimeout(r, delays.splice(wait, 1)[0].ms));
    const reply = (body) => ({ ok: true, status: 200, json: async () => body });
    const failure = failures.find((f) => f.when(query, variables));
    if (failure) return reply({ errors: [{ message: failure.message }] });
    try {
      return reply({ data: answer(query, variables) });
    } catch (error) {
      return reply({ errors: [{ message: error.message }] });
    }
  }));

  const boardFor = (key) => boards.get(boardIdOf(key));
  const colId = (key, field) => (field === "sync_status" ? pushTarget(key).statusColumn : field === "link" ? pushTarget(key).linkColumn : colOf(key, field));
  return {
    calls,
    // כל מה שנכתב ל-Monday (בלי קריאות).
    writes: () => calls.filter((c) => /^\s*mutation/.test(c.query)),
    // פריט חדש. values: לפי שם השדה בסנכרון, בצורה שנשלחת ל-Monday. record: הרשומה שהוא מקושר אליה.
    addItem(key, id, name, values = {}, { record = null, group } = {}) {
      const b = boardFor(key);
      const item = { id: String(id), name, group: group || b.config.group, state: "active", cells: {} };
      write(b, item, Object.fromEntries(Object.entries(values).map(([f, v]) => [colId(key, f), v])));
      if (record) write(b, item, { [b.config.linkColumn]: { url: linkTo(key, record), text: "Base44" } });
      b.items.push(item);
      return item;
    },
    // עריכה ידנית של מישהו במאנדי.
    edit(id, values) {
      const b = boardOfItem(id);
      const item = b.items.find((i) => i.id === String(id));
      write(b, item, Object.fromEntries(Object.entries(values).map(([f, v]) => [f === "name" ? "name" : colId(b.config.key, f), v])));
    },
    remove(id) { find(id).state = "deleted"; },
    items: (key) => boardFor(key).items.filter((i) => i.state === "active"),
    text(id, field) { const b = boardOfItem(id); const item = b.items.find((i) => i.id === String(id)); return field === "name" ? item.name : item.cells[colId(b.config.key, field)]?.text || ""; },
    log: (key, itemId, { user = "1", event = "update_column_value" } = {}) => logs.push({ board: boardIdOf(key), event, entity: "pulse", data: JSON.stringify({ pulse_id: Number(itemId) }), user_id: user }),
    // כל קריאה שמתאימה ל-when נכשלת, עד heal().
    fail: (when, message = "Monday is down") => failures.push({ when, message }),
    // הקריאה הבאה שמתאימה ל-when נענית באיחור.
    delayOnce: (when, ms) => delays.push({ when, ms }),
    heal: () => failures.splice(0),
  };
}
