// ── שלב הקישור הראשוני. למנהל בלבד. ──
// תצוגה מקדימה (קריאה בלבד): הזוגות שדוח הצל מצא, ומה מהם אפשר לקשר.
// כתיבה: השרת בונה את התוכנית מחדש רגע לפני, ובודק שכל זוג שנבחר עדיין מוכן לקישור. אם משהו השתנה — לא נכתב כלום.
// נכתבת רק עמודת base44 בפריט ב-Monday, בבורדי test_sync שנפתחו לכתיבה. ב-Base44 לא נכתב כלום.
// הכתיבה לפי הסדר, ועוצרת בשגיאה הראשונה. התשובה כוללת תוצאה לכל זוג,
// ואימות: קריאה חוזרת של הבורד אחרי הכתיבה, ובדיקה שכל פריט שנכתב מזוהה עכשיו לפי עמודת base44 מול אותה רשומה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertRunning } from "@/lib/monday/sync/pause.server";
import { writeLinkColumn } from "@/lib/monday/client.server";
import { LINK_BOARD_KEYS, MONDAY_LINK, linkTarget } from "@/lib/monday/link/config";
import { checkRequest, linkBase, linkPlan, linkValue } from "@/lib/monday/link/plan";
import { buildShadowReport } from "@/lib/monday/shadow/reports.server";

function adminOnly(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
}

function enabledTarget(key) {
  const target = linkTarget(key);
  if (!target?.enabled) throw Object.assign(new Error("הבורד הזה עוד לא פתוח לקישור"), { status: 400 });
  return target;
}

async function freshPlan(context, target) {
  const { board, report } = await buildShadowReport(context.getBase44().asServiceRole, target.key);
  const plan = linkPlan({ report, items: report.source?.mondayItems, records: report.source?.base44Records, target });
  return { board, plan, truncated: report.truncated };
}

// אימות אחרי כתיבה (קריאה בלבד). כשל בקריאה לא מבטל את מה שנכתב — רק מדווח.
async function verifyWrites(context, target, results) {
  const written = results.filter((r) => r.status === "written");
  if (!written.length) return null;
  try {
    const { plan, truncated } = await freshPlan(context, target);
    const rows = new Map(plan.rows.map((r) => [r.itemId, r]));
    const missing = written.filter((w) => {
      const row = rows.get(w.itemId);
      return !(row?.status === "linked" && row.recordId === w.recordId);
    });
    return {
      checked: written.length,
      linked: written.length - missing.length,
      missing: missing.map((w) => ({ itemId: w.itemId, itemName: w.itemName })),
      summary: plan.summary,
      truncated: !!(truncated?.monday || truncated?.base44),
    };
  } catch (error) {
    return { error: String(error?.message || error).slice(0, 300) };
  }
}

export const previewMondayLinks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(LINK_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const target = enabledTarget(data.board);
    const { board, plan, truncated } = await freshPlan(context, target);
    return { readAt: new Date().toISOString(), board: { key: board.key, id: board.id, name: board.name }, route: target.route, ...plan, truncated };
  });

const PairSchema = z.object({ itemId: z.string().regex(/^\d{1,20}$/), recordId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) });

export const applyMondayLinks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      board: z.enum(LINK_BOARD_KEYS),
      origin: z.string().max(200),
      pairs: z.array(PairSchema).min(1).max(MONDAY_LINK.maxPerRun),
    })
  )
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const target = enabledTarget(data.board);
    await assertRunning(context.getBase44().asServiceRole, data.board);
    const base = linkBase(MONDAY_LINK, data.origin);
    if (!base) throw Object.assign(new Error("כתובת הבסיס לקישור לא תקינה (רק https)"), { status: 400 });
    const { board, plan, truncated } = await freshPlan(context, target);
    // קריאה חלקית יכולה להסתיר קישור קיים או התאמה כפולה — לא כותבים.
    if (truncated?.monday || truncated?.base44) throw Object.assign(new Error("הקריאה נעצרה במגבלה, ולכן לא נכתב כלום"), { status: 409 });
    const { accepted, rejected } = checkRequest(plan, data.pairs);
    const at = new Date().toISOString();
    const head = { at, board: { key: board.key, id: board.id, name: board.name }, base };
    if (rejected.length) return { ...head, written: 0, rejected, results: [] };

    const results = [];
    let stopped = false;
    for (const row of accepted) {
      const pair = { itemId: row.itemId, recordId: row.recordId, itemName: row.itemName, recordName: row.recordName };
      if (stopped) {
        results.push({ ...pair, status: "not_attempted" });
        continue;
      }
      try {
        await writeLinkColumn(target.boardId, row.itemId, target.column, linkValue(base, target, row.recordId, MONDAY_LINK.text));
        results.push({ ...pair, status: "written" });
      } catch (error) {
        results.push({ ...pair, status: "failed", error: String(error?.message || error).slice(0, 300) });
        stopped = true;
      }
    }
    const verify = await verifyWrites(context, target, results);
    return { ...head, written: results.filter((r) => r.status === "written").length, rejected: [], results, verify };
  });
