// ── הכפתור "סנכרון עם Monday" בראש כל מסך. למנהל בלבד. זמני: יוחלף בריצה מתוזמנת וב-webhook, על אותה לוגיקה. ──
// מסך רשימה (לוח ראשי, לקוחות, מרצים): בורד שלם בכל קריאה — הזוגות המקושרים בשני הכיוונים, ויצירת פריטים לרשומות שאין להן.
// עמוד רשומה: רק הרשומה הזו, בשני הכיוונים. סטטוס: שגיאות פתוחות מהסנכרון בשמירה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_AUTO, SYNC_BOARD_KEYS, SYNC_RECORD_BOARDS as RECORD_BOARDS, SYNC_RECORD_RELATED } from "@/lib/monday/sync/config";
import { propagateWrites } from "@/lib/monday/sync/auto.server";
import { afterRecordIds, relatedRecordIds } from "@/lib/monday/sync/related.server";
import { clearItemError, openErrors } from "@/lib/monday/sync/items.server";
import { assertRunning, isPaused, pauseState } from "@/lib/monday/sync/pause.server";
import { PAUSED_TEXT, isBoardPaused } from "@/lib/monday/sync/pause";
import { pushTarget } from "@/lib/monday/push/config";
import { tickStatus } from "@/lib/monday/sync/tick.server";
import { relinkAfter } from "@/lib/monday/sync/relink.server";
import { syncBoard, syncRecords } from "@/lib/monday/sync/run.server";
import { mondayLinks } from "@/lib/monday/open.server";
import { ROUTINE_HOLDS } from "@/lib/monday/sync/hold-text";
import { isUnsent } from "@/lib/monday/sync/unsent";
import { MONDAY_CREATE_FROM_ITEM } from "@/lib/monday/sync/config";
import { claimItem, itemDraft, unlinkedItems } from "@/lib/monday/sync/from-item.server";
import { releaseMondaySync, saveRecord } from "@/lib/schema/writer.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const fail = (message, status) => Object.assign(new Error(message), { status });

function adminService(context) {
  if (context.user.role !== "admin") throw fail("Forbidden", 403);
  return steadyService(context.getBase44().asServiceRole);
}

// סיכום קצר לתצוגה: בלי ערכים מהרשומות, רק שמות, שדות וסיבות.
function boardSummary(key, res) {
  const results = res.results || [];
  const created = res.created?.results || [];
  const failed = [
    ...results.filter((r) => r.status === "failed").map((r) => ({ name: r.name, error: r.error })),
    ...created.filter((r) => r.status === "failed").map((r) => ({ name: r.name, error: r.error })),
    // הפריט סונכרן, אבל מה שנוסף עליו (קבצים ועדכון של משוב) לא הושלם.
    ...(res.extraErrors || []).map((r) => ({ name: null, error: r.error })),
  ];
  return {
    board: key,
    name: res.board?.name || key,
    changed: Boolean(res.changed),
    // הבורד מושבת (sync/pause): שום דבר לא נקרא ולא נכתב.
    paused: Boolean(res.paused),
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
    // פריטים שסונכרנו ויש בהם ערך שלא נכתב ל-Monday (sync/unsent): כמה, והראשון.
    unsent: { count: res.unsent?.length || 0, sample: res.unsent?.[0] || null },
    memorySaved: Boolean(res.memorySaved?.saved),
    held: heldSummary(res.held),
    // פריטים לא מקושרים שקיבלו "סטטוס סנכרון" (החלטה 18): כמה, ולפי תווית.
    unlinked: {
      written: (res.unlinked?.results || []).filter((r) => r.written).length,
      waiting: res.unlinked?.waiting || 0,
      byStatus: (res.unlinked?.results || []).filter((r) => r.written).reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {}),
    },
  };
}

// כמה רשומות באותו בורד (למשל כל אנשי הקשר של לקוח) ← שורה אחת: הסטטוס החשוב ביותר, וכל מה שעבר.
const STATUS_ORDER = ["failed", "paused", "not_attempted", "created", "synced", "not_created", "not_on_board", "unchanged"];
function recordsSummary(key, list = []) {
  // extraError: הפריט סונכרן, אבל מה שנוסף עליו (קבצים ועדכון של משוב) לא הושלם.
  const records = list.map((r) => (r.extraError ? { ...r, status: "failed", error: r.extraError } : r));
  const statuses = records.map((r) => r.status);
  const status = STATUS_ORDER.find((s) => statuses.includes(s)) || statuses[0] || "unchanged";
  // מה שלא נכתב ל-Monday (unsent) מוצג בשורה משלו, ולכן לא נספר שוב כשדה מוחזק.
  const held = records.flatMap((r) => r.held || []).filter((h) => !isUnsent(h));
  return {
    board: key,
    records: records.length,
    status,
    // כמה רשומות בכל סטטוס, כשיש יותר מאחת (למשל 2 נוצרו, 1 עודכנה).
    statusCounts: records.length > 1 ? Object.fromEntries(STATUS_ORDER.map((s) => [s, statuses.filter((x) => x === s).length]).filter(([, n]) => n)) : null,
    pushed: records.flatMap((r) => r.pushed || []),
    pulled: records.flatMap((r) => r.pulled || []),
    held: held.length,
    heldReasons: [...new Set(held.map((h) => h.reason))],
    // שדות מוחזקים שאינם שגרתיים (עד 5): העמודה והסיבה — לפריט Monday ב"דורש תשומת לב" בפנייה.
    heldNotable: held.filter((h) => !ROUTINE_HOLDS.has(h.reason)).slice(0, 5).map((h) => ({ label: h.label || h.field || "", reason: h.reason, message: h.message || null })),
    error: records.find((r) => r.error)?.error || null,
    unsent: [...new Set(records.map((r) => r.unsent).filter(Boolean))].join(" · ").slice(0, 400) || null,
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
    // מה שנמשך ל-Base44 עובר גם לבורדים האחרים (למשל טלפון של איש קשר ← פריט הלקוח והפניות שלו).
    const prop = await propagateWrites(service, (res.results || []).flatMap((r) => r.writes || []));
    if (res.created?.results?.some((r) => r.status === "created")) await relinkAfter(service, data.board);
    return { at: new Date().toISOString(), ...boardSummary(data.board, res), propagation: prop };
  });

export const syncRecordWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: z.enum(Object.keys(RECORD_BOARDS)), id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), origin: z.string().max(200) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    const boards = [];
    const writes = [];
    const unsent = new Map(); // בורד ← הרשומות שיש בהן ערך שלא נכתב
    const createdOn = [];
    // קודם הרשומות הקשורות (למשל אנשי הקשר של הלקוח), ואז הרשומה עצמה.
    const related = SYNC_RECORD_RELATED[data.entity]?.length ? await relatedRecordIds(service, data.entity, data.id) : new Map();
    const after = await afterRecordIds(service, data.entity, data.id);
    const runs = [...[...related].filter(([, ids]) => ids.length), ...RECORD_BOARDS[data.entity].map((key) => [key, [data.id]]), ...after];
    for (const [key, ids] of runs) {
      try {
        const res = await syncRecords(service, key, ids, { pull: true, creates: MONDAY_AUTO.createsOnSave, origin: data.origin });
        for (const r of res.records) writes.push(...(r.writes || []));
        boards.push(recordsSummary(key, res.records));
        unsent.set(key, new Set(res.records.filter((r) => r.unsent).map((r) => r.recordId)));
        if (res.records.some((r) => r.status === "created")) createdOn.push(key);
      } catch (error) {
        boards.push({ board: key, records: ids.length, status: "failed", pushed: [], pulled: [], held: 0, heldReasons: [], heldNotable: [], error: String(error?.message || error).slice(0, 300) });
      }
    }
    // נוצר פריט: מה שחיכה לו בבורדים האחרים מושלם מיד (למשל איש קשר שסונכרן לפני שללקוח היה פריט).
    for (const key of createdOn) {
      for (const [other, ids] of await relinkAfter(service, key)) {
        const left = unsent.get(other);
        for (const id of ids) left?.delete(id);
        const line = left && !left.size && boards.find((b) => b.board === other);
        if (line) line.unsent = null;
      }
    }
    const propagation = await propagateWrites(service, writes);
    return { at: new Date().toISOString(), boards, propagation };
  });

export const mondaySyncErrors = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ boards: z.array(z.enum(SYNC_BOARD_KEYS)).min(1).max(SYNC_BOARD_KEYS.length) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    // _tick: מצב הריצה המתוזמנת האחרונה (מתי, ואם נכשלה — למה).
    // _paused: כל הבורדים שבמסך מושבתים.
    const [errors, tick, pause] = await Promise.all([openErrors(service, data.boards), tickStatus(service).catch(() => null), pauseState(service)]);
    return { ...errors, _tick: tick, _paused: Boolean(pause && data.boards.every((k) => isBoardPaused(pause, k))) };
  });

// "לנסות שוב" במסך "מצב ובעיות": סנכרון של הרשומה בבורד שבו הבעיה, בשני הכיוונים. למנהל בלבד.
// הרשומה כבר לא קיימת ב-Base44 (נמחקה): אין מה לסנכרן, והשגיאה יורדת.
export const retryMondayProblem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), recordId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), origin: z.string().max(200) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    await assertRunning(service, data.board);
    const E = service.entities[pushTarget(data.board).entity];
    const found = await E.filter({ id: { $in: [data.recordId] } }, { limit: 1 });
    if (!(Array.isArray(found) ? found : found?.items || []).length) {
      await clearItemError(service, data.board, data.recordId);
      return { board: data.board, status: "record_deleted", error: null };
    }
    const res = await syncRecords(service, data.board, [data.recordId], { pull: true, creates: MONDAY_AUTO.createsOnSave, origin: data.origin });
    const propagation = await propagateWrites(service, res.records.flatMap((r) => r.writes || []));
    // הבעיה נפתרה (למשל ללקוח יש עכשיו פריט): גם מה שחיכה לו בבורדים האחרים.
    if (res.records.some((r) => ["created", "synced", "unchanged"].includes(r.status) && !r.unsent)) await relinkAfter(service, data.board);
    return { ...recordsSummary(data.board, res.records), propagation };
  });

// "פתיחה ב-Monday" בתפריט של עמוד רשומה: קישור לפריט בכל בורד (או ריק, אם הרשומה לא מקושרת). למנהל בלבד.
export const mondayRecordLinks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ entity: z.enum(Object.keys(RECORD_BOARDS)), id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) }))
  .handler(async ({ context, data }) => ({ links: await mondayLinks(adminService(context), data.entity, data.id) }));

// ── פנייה מפריט ב-Monday ("צור באפליקציה", שלב 2, החלטה 18). למנהל בלבד. ──
const FromBoard = z.enum(MONDAY_CREATE_FROM_ITEM.boards.length ? MONDAY_CREATE_FROM_ITEM.boards : ["sales"]);
const ItemId = z.string().regex(/^\d{1,20}$/);

// הפריטים הלא מקושרים בבורד (רשימת "פריטים חדשים מ-Monday"). קריאה בלבד.
export const mondayUnlinkedItems = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: FromBoard }))
  .handler(async ({ context, data }) => unlinkedItems(adminService(context), data.board));

// טיוטת הטופס "פנייה חדשה" מפריט לא מקושר. קריאה בלבד.
export const mondayItemDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: FromBoard, itemId: ItemId }))
  .handler(async ({ context, data }) => {
    adminService(context);
    return itemDraft(data.board, data.itemId);
  });

// שמירת הפנייה שנפתחה מהפריט: כמו adminSaveRecord (יצירה, כל הכללים), והסנכרון בשמירה מעוכב (mondayHold) עד שהפריט
// מקושר לרשומה החדשה — כך הסנכרון לא יוצר פריט נוסף. קישור שנכשל: הסנכרון ממשיך כרגיל (נוצר פריט), והסיבה חוזרת.
export const adminCreateFromMondayItem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: FromBoard, itemId: ItemId, origin: z.string().max(200), data: z.record(z.string(), z.any()) }))
  .handler(async ({ context, data }) => {
    const service = adminService(context);
    // בהשבתה הפריט לא היה מתקשר לפנייה, ובהפעלה מחדש היה נוצר לה פריט נוסף. לכן לא נשמר כלום.
    if (await isPaused(service, data.board)) return { ok: false, errors: { _form: `${PAUSED_TEXT}, ולכן אי אפשר לפתוח פנייה מפריט. אפשר לנסות שוב אחרי ההפעלה מחדש` } };
    const hold = [];
    const res = await saveRecord({ service, entity: "Opportunity", data: data.data, mode: "app", actor: { userId: context.user.id, isAdmin: true }, mondayHold: hold });
    let monday = null;
    try {
      if (res.ok && res.record?.id) monday = await claimItem(service, data.board, String(res.record.id), data.itemId, data.origin);
    } catch (error) {
      monday = { ok: false, error: String(error?.message || error).slice(0, 300) };
    } finally {
      await releaseMondaySync(service, hold);
    }
    return { ...res, monday };
  });

