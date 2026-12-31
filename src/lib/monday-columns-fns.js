// ── עמוד הניהול "סנכרון עם Monday" (/settings/monday): אילו עמודות פתוחות לעריכה ב-Monday. קריאה ושמירה — מנהלים בלבד. ──
// הרשימה והכללים ב-monday/sync/columns, האחסון ב-monday/sync/columns.server. עמודה נעולה נדחית גם כאן, ולא רק במסך.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { SYNC_BOARD_KEYS } from "@/lib/monday/sync/config";
import { MONDAY_COLUMNS, columnKey, isOpenable } from "@/lib/monday/sync/columns";
import { readColumns, saveColumn } from "@/lib/monday/sync/columns.server";
import { SYNC_SPECS, rememberBoard } from "@/lib/monday/sync/run.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const LOG_SHOWN = 30;

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return steadyService(context.getBase44().asServiceRole);
}

// הבורדים לתצוגה: קודם אלה שיש בהם מה לפתוח. locked — שמות העמודות הנעולות (כולל כאלה שנכתבות רק ביצירת הפריט).
function pageData(columns) {
  const order = [...Object.keys(MONDAY_COLUMNS.open), ...SYNC_BOARD_KEYS.filter((k) => !MONDAY_COLUMNS.open[k])];
  const boards = order.map((key) => {
    const fields = SYNC_SPECS[key].fields;
    const labelOf = (field) => fields.find((f) => f.field === field)?.label || field;
    return {
      key,
      name: MONDAY_BOARD_NAMES[key] || key,
      columns: (MONDAY_COLUMNS.open[key] || []).map((field) => {
        const s = columns[columnKey(key, field)];
        return { field, label: labelOf(field), open: Boolean(s?.open), clear: Boolean(s?.clear) };
      }),
      locked: fields.filter((f) => !isOpenable(key, f.field)).map((f) => f.label),
    };
  });
  const log = boards
    .flatMap((b) => b.columns.flatMap((c) => (columns[columnKey(b.key, c.field)]?.log || []).map((e) => ({ at: e.at, name: e.name || "", board: b.name, label: c.label, open: Boolean(e.open), clear: Boolean(e.clear) }))))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, LOG_SHOWN);
  return { boards, log };
}

export const getMondayColumns = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const got = await readColumns(adminService(context));
    return got.ok ? { ok: true, ...pageData(got.columns) } : { ok: false, error: got.error };
  });

export const saveMondayColumn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), field: z.string().regex(/^[a-z_]{1,60}$/), open: z.boolean(), clear: z.boolean() }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    const actor = { id: context.user.id, name: context.user.full_name || context.user.email || "" };
    const res = await saveColumn(service, { ...data, actor, beforeOpen: () => rememberBoard(service, data.board) });
    return res.ok ? { ok: true, ...pageData(res.columns) } : { ok: false, error: res.error };
  });
