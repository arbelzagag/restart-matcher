// ── הכפתור "סנכרון עם Monday" בראש כל מסך. למנהל בלבד. זמני: יוחלף בריצה מתוזמנת וב-webhook, על אותה לוגיקה. ──
// מסך רשימה (לוח ראשי, לקוחות, מרצים): בורד שלם בכל קריאה — הזוגות המקושרים בשני הכיוונים, ויצירת פריטים לרשומות שאין להן.
// עמוד רשומה: רק הרשומה הזו, בשני הכיוונים. סטטוס: שגיאות פתוחות מהסנכרון בשמירה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_AUTO, SYNC_BOARD_KEYS, SYNC_RECORD_BOARDS as RECORD_BOARDS } from "@/lib/monday/sync/config";
import { openErrors } from "@/lib/monday/sync/items.server";
import { tickStatus } from "@/lib/monday/sync/tick.server";
import { syncBoard, syncRecords } from "@/lib/monday/sync/run.server";
import { mondayLinks } from "@/lib/monday/open.server";
import { ROUTINE_HOLDS } from "@/lib/monday/sync/hold-text";

const fail = (message, status) => Object.assign(new Error(message), { status });

function adminService(context) {
  if (context.user.role !== "admin") throw fail("Forbidden", 403);
  return context.getBase44().asServiceRole;
}

// סיכום קצר לתצוגה: בלי ערכים מהרשומות, רק שמות, שדות וסיבות.
function boardSummary(key, res) {
  const results = res.results || [];
  const created = res.created?.results || [];
  const failed = [
    ...results.filter((r) => r.status === "failed").map((r) => ({ name: r.name, error: r.error })),
    ...created.filter((r) => r.status === "failed").map((r) => ({ name: r.name, error: r.error })),
  ];
  return {
    board: key,
    name: res.board?.name || key,
    changed: Boolean(res.changed),
    toMonday: results.reduce((n, r) => n + (r.pushed?.length || 0), 0),
    toBase44: results.reduce((n, r) => n + (r.pulled?.length || 0), 0),
    rows: results.filter((r) => r.status === "written").length,
    created: created.filter((r) => r.status === "created").length,
    createsWaiting: Math.max(0, (res.created?.waiting || 0) - created.filter((r) => r.status === "created").length),
    createError: res.created?.error || null,
    // רשומות שהיה להן פריט, והוא כבר לא מקושר (נמחק ב-Monday?) — לא נוצר להן פריט חדש.
    lostItems: res.created?.excluded || 0,
    notAttempted: results.filter((r) => r.status === "not_attempted").length + created.filter((r) => r.status === "not_attempted").length,
    failed,
    verifyMissing: res.verify?.missing?.length || 0,
    memorySaved: Boolean(res.memorySaved?.saved),
    held: heldSummary(res.held),
  };
}

// שדות מוחזקים: כמה, כמה לכל סיבה, ועד 5 דוגמאות — סיבות חריגות קודם.
function heldSummary(held = []) {
  const byReason = {};
  for (const h of held) byReason[h.reason] = (byReason[h.reason] || 0) + 1;
  const sample = [...held].sort((a, b) => Number(ROUTINE_HOLDS.has(a.reason)) - Number(ROUTINE_HOLDS.has(b.reason))).slice(0, 5);
  return { count: held.length, byReason, sample };
}

export const syncBoardWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), origin: z.string().max(200) }))
  .handler(async ({ context, data }) => {
    const started = Date.now();
    const service = adminService(context);
    const res = await syncBoard(service, data.board, { creates: true, origin: data.origin, started });
    return { at: new Date().toISOString(), ...boardSummary(data.board, res) };
  });

export const syncRecordWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: z.enum(Object.keys(RECORD_BOARDS)), id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), origin: z.string().max(200) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    const boards = [];
    for (const key of RECORD_BOARDS[data.entity]) {
      try {
        const res = await syncRecords(service, key, [data.id], { pull: true, creates: MONDAY_AUTO.createsOnSave, origin: data.origin });
        const r = res.records[0] || {};
        boards.push({ board: key, status: r.status, pushed: r.pushed || [], pulled: r.pulled || [], held: (r.held || []).length, heldReasons: [...new Set((r.held || []).map((h) => h.reason))], error: r.error || null });
      } catch (error) {
        boards.push({ board: key, status: "failed", pushed: [], pulled: [], held: 0, error: String(error?.message || error).slice(0, 300) });
      }
    }
    return { at: new Date().toISOString(), boards };
  });

export const mondaySyncErrors = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ boards: z.array(z.enum(SYNC_BOARD_KEYS)).min(1).max(SYNC_BOARD_KEYS.length) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    // _tick: מצב הריצה המתוזמנת האחרונה (מתי, ואם נכשלה — למה).
    const [errors, tick] = await Promise.all([openErrors(service, data.boards), tickStatus(service).catch(() => null)]);
    return { ...errors, _tick: tick };
  });

// "פתיחה ב-Monday" בתפריט של עמוד רשומה: קישור לפריט בכל בורד (או ריק, אם הרשומה לא מקושרת). למנהל בלבד.
export const mondayRecordLinks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: z.enum(Object.keys(RECORD_BOARDS)), id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) }))
  .handler(async ({ context, data }) => ({ links: await mondayLinks(adminService(context), data.entity, data.id) }));
