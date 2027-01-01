// ── המסך "סנכרון עם Monday · מצב ובעיות" (/settings/monday): מצב, השבתה והפעלה, בעיות, והשלמה אחרי השבתה. מנהלים בלבד. ──
// הכללים: monday/sync/pause. האחסון: pause.server. מה עומד להשתנות וההשלמה: catch-up.server. הבעיות: problems.server.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { boardCheck, catchUpStep, openBoards, resumes, setPause } from "@/lib/monday/sync/catch-up.server";
import { SYNC_BOARD_KEYS } from "@/lib/monday/sync/config";
import { MONDAY_PAUSE, isBoardPaused } from "@/lib/monday/sync/pause";
import { PAUSE_SCOPES, pauseState, readPause } from "@/lib/monday/sync/pause.server";
import { listSyncProblems } from "@/lib/monday/sync/problems.server";
import { tickStatus } from "@/lib/monday/sync/tick.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const LOG_SHOWN = 20;
const ALL = MONDAY_PAUSE.all;
const nameOf = (key) => (key === ALL ? "כל הסנכרון" : MONDAY_BOARD_NAMES[key] || key);

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return steadyService(context.getBase44().asServiceRole);
}

// המצב לתצוגה. resumes: אילו בורדים יחזרו לפעול בהפעלה — הם אלה שנבדקים לפניה ומושלמים אחריה.
function pauseOut(state) {
  const who = (scope) => (state.scopes[scope]?.on ? { at: state.scopes[scope].at, name: state.scopes[scope].name } : null);
  const log = PAUSE_SCOPES.flatMap((scope) => (state.scopes[scope]?.log || []).map((e) => ({ at: e.at, name: e.name || "", scope, scopeName: nameOf(scope), on: Boolean(e.on) })));
  return {
    all: who(ALL) && { ...who(ALL), resumes: resumes(state, ALL) },
    boards: openBoards().map((key) => ({
      key,
      name: nameOf(key),
      paused: who(key),
      resumes: who(key) ? resumes({ ...state, scopes: { ...state.scopes, [ALL]: null } }, key) : [],
      catchUp: Boolean(state.catchUp[key]?.pending && !isBoardPaused(state, key)),
    })),
    log: log.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, LOG_SHOWN),
  };
}

// הכול למסך, בלי קריאה ל-Monday.
export const getMondayStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    const [state, problems, tick] = await Promise.all([readPause(service), listSyncProblems(service), tickStatus(service).catch(() => null)]);
    return {
      pause: state.ok ? { ok: true, ...pauseOut(state) } : { ok: false, error: state.error },
      problems,
      tick: tick && { startedAt: tick.startedAt, status: tick.status, error: tick.error },
    };
  });

// לפס שמעל המסכים: רק מה מושבת, וממתי.
export const getMondayPause = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const state = await pauseState(adminService(context));
    const all = state?.scopes[ALL];
    if (all?.on) return { all: true, at: all.at, name: all.name, boards: [] };
    return { all: false, at: null, name: "", boards: state ? openBoards().filter((k) => state.scopes[k]?.on).map(nameOf) : [] };
  });

export const setMondayPause = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ scope: z.enum(PAUSE_SCOPES), on: z.boolean() }))
  .handler(async ({ context, data }) => {
    const actor = { id: context.user.id, name: context.user.full_name || context.user.email || "" };
    const res = await setPause(adminService(context), { ...data, actor });
    return res.ok ? { ok: true, pause: { ok: true, ...pauseOut(res.state) } } : { ok: false, error: res.error };
  });

// מה סנכרון מלא של הבורד ישנה עכשיו, ומה לא יכול לעבור ולמה. קריאה בלבד.
export const checkMondayBoard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS) }))
  .handler(async ({ context, data }) => boardCheck(adminService(context), data.board));

// צעד אחד בהשלמה של בורד אחרי הפעלה מחדש. עובד רק על בורד שמסומן להשלמה.
export const catchUpMondayBoard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), origin: z.string().max(200) }))
  .handler(async ({ context, data }) => catchUpStep(adminService(context), data.board, { origin: data.origin }));
