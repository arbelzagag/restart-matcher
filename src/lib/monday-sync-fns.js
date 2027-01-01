// ── חלק 4, סנכרון שוטף. למנהל בלבד. הכרטיס "סנכרון עכשיו" בעמוד הניהול; הלוגיקה עצמה ב-monday/sync/run.server. ──
// תצוגה מקדימה (קריאה בלבד): מה יעבור לאן בזוגות המקושרים, ומה מוחזק ולמה.
// סנכרון: השרת בונה את התוכנית מחדש. אם נשלחה חתימה מהתצוגה המקדימה והתוכנית השתנתה — לא נכתב כלום.
// ל-Monday: רק עמודות הבורד (push/config). ל-Base44: רק השדות שבהגדרות (sync/config), במצב ייבוא, בלי אוטומציות והודעות.
// הכתיבה לפי הסדר ועוצרת בשגיאה הראשונה. אחריה: דוח צל חדש, אימות, ושמירת הזיכרון מהמצב שנקרא בו.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_AUTO, SYNC_BOARD_KEYS, conflictOf } from "@/lib/monday/sync/config";
import { openItemStore, storeOut } from "@/lib/monday/sync/items.server";
import { assertRunning } from "@/lib/monday/sync/pause.server";
import { columnSetup, planSync, syncBoard } from "@/lib/monday/sync/run.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const fail = (message, status) => Object.assign(new Error(message), { status });
const boardOut = (board) => ({ key: board.key, id: board.id, name: board.name });

function adminOnly(context) {
  if (context.user.role !== "admin") throw fail("Forbidden", 403);
}

const planOut = (plan) => ({ rows: plan.rows, summary: plan.summary, sig: plan.sig });

export const previewMondaySync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const service = steadyService(context.getBase44().asServiceRole);
    const t = await columnSetup(service, data.board);
    const store = await openItemStore(service, t.key);
    const { board, plan, truncated } = await planSync(service, t, store.memory, { ttlMs: MONDAY_AUTO.structureCacheMs });
    return { readAt: new Date().toISOString(), board: boardOut(board), route: t.push.route, conflict: conflictOf(t.target), memory: storeOut(store), ...planOut(plan), truncated };
  });

export const runMondaySync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), sig: z.string().regex(/^[0-9a-f]{8}$/).optional() }))
  .handler(async ({ context, data }) => {
    const started = Date.now();
    adminOnly(context);
    const service = steadyService(context.getBase44().asServiceRole);
    await assertRunning(service, data.board);
    return syncBoard(service, data.board, { sig: data.sig || null, started });
  });
