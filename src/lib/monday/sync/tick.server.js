// ── ריצה מתוזמנת: מה שהשתנה ב-Monday מאז הריצה הקודמת עובר ל-Base44, ומשם לבורדים האחרים. ──
// Workflow של Base44 קורא כל 5 דקות ל-/api/public-routes/monday-sync-tick (tick-route.server).
// 1. קריאה אחת ליומן הפעילות של כל הבורדים ← אילו פריטים השתנו (client.server listChangedItems).
// 2. לכל בורד: הרשומות של הפריטים האלה (לפי הזיכרון, ואם אין — לפי עמודת הקישור), ורשומות עם שגיאה שהגיע זמנן לניסיון חוזר.
//    הן מסונכרנות בשני הכיוונים, לפי אותם כללים של הכפתור (syncRecords). בורד עם יותר מדי שינויים — קריאת הבורד כולו (syncBoard).
// 3. מה שנכתב ל-Base44 עובר בדחיפה לבורדים האחרים (כמו שמירה בממשק, בלי יצירת פריטים).
// 4. רשת ביטחון: רשומות שנשמרו ב-Base44 מאז הריצה הקודמת מסונכרנות שוב לפי כללי השמירה (recentSaves).
// 5. אחרי השבתה: בורדים שעוד מחכים להשלמה מקבלים סנכרון מלא (catch-up). בזמן השבתה — הכול מושבת: הריצה לא מתחילה;
//    בורד אחד: הריצה מדלגת עליו.
// 6. קישורים בעמודת base44 שמובילים לכתובת אחרת מזו שבהגדרות מתעדכנים, פעם אחת לכל בורד (link-address.server).
// פריט חדש או לא מקושר ב-Monday לא נוצר ב-Base44 (החלטה פתוחה) — רק נספר.
// הסימן של הריצה: שורה ב-MondaySyncItem עם board_key "_tick" — מתי התחילה הריצה האחרונה, עד מתי נקרא היומן בהצלחה, ומה יצא.
import { listChangedItems, listShadowItemsByIds } from "@/lib/monday/client.server";
import { recordIdFromLink } from "@/lib/monday/shadow/values";
import { WATCHED, runEvents } from "@/lib/monday/sync/auto.server";
import { MONDAY_AUTO, MONDAY_FEEDBACK, MONDAY_SYNC, MONDAY_TICK } from "@/lib/monday/sync/config";
import { runCatchUps } from "@/lib/monday/sync/catch-up.server";
import { guardMs } from "@/lib/monday/sync/interval";
import { refreshLinkAddresses } from "@/lib/monday/sync/link-address.server";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { MONDAY_PAUSE, PAUSE_UNKNOWN_TEXT, isBoardPaused } from "@/lib/monday/sync/pause";
import { pauseState } from "@/lib/monday/sync/pause.server";
import { syncBoard, syncRecords, syncSetup, syncUnlinkedItems } from "@/lib/monday/sync/run.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

export const TICK_KEY = "_tick";
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const errText = (error) => String(error?.message || error).slice(0, 300);
const iso = (ms) => new Date(ms).toISOString();

function readState(row) {
  try {
    const s = JSON.parse(row?.memory || "{}");
    return s && typeof s === "object" ? s : {};
  } catch {
    return {};
  }
}

// השורה של הריצה. כמה שורות (למשל שתי ריצות ראשונות במקביל) — נשארת העדכנית.
async function tickRow(E) {
  const rows = rowsOf(await E.filter({ board_key: TICK_KEY }, { limit: 10 }));
  rows.sort((a, b) => String(b.synced_at || "").localeCompare(String(a.synced_at || "")));
  for (const extra of rows.slice(1)) await E.delete(extra.id).catch(() => null);
  return rows[0] || null;
}

// מצב הריצה האחרונה, לתצוגה ליד הכפתור.
export async function tickStatus(service) {
  const E = service.entities[MONDAY_SYNC.itemEntity];
  const row = await tickRow(E).catch(() => null);
  if (!row) return null;
  const state = readState(row);
  return { startedAt: row.synced_at || null, okAt: state.okAt || null, status: state.status || null, error: row.last_error || null, summary: state.summary || null };
}

// הרשומות של הפריטים: מהזיכרון, ואם אין — מעמודת הקישור (קריאה של הפריטים האלה בלבד). פריט בלי קישור — נספר.
// byItem: הרשומה של כל פריט שנמצאה לו רשומה (לדיווח על כל התראה).
export async function recordsOfItems(t, store, itemIds) {
  const records = new Set();
  const byItem = new Map();
  const unknown = [];
  for (const item of itemIds) {
    const r = store.byItem.get(item)?.record_id || store.legacy?.memory?.get(item)?.r;
    if (r) {
      records.add(String(r));
      byItem.set(item, String(r));
    } else unknown.push(item);
  }
  let unlinked = 0;
  // פריטים שנקראו ואין להם קישור — ל"סטטוס סנכרון" שלהם (החלטה 18).
  const unlinkedIds = [];
  for (let i = 0; i < unknown.length; i += 100) {
    const part = unknown.slice(i, i + 100);
    const { items } = await listShadowItemsByIds(t.push.boardId, part, [t.push.linkColumn]);
    const found = new Set();
    for (const item of items) {
      found.add(String(item.id));
      const id = recordIdFromLink((item.column_values || []).find((c) => c.id === t.push.linkColumn), t.push.route);
      if (id) {
        records.add(String(id));
        byItem.set(String(item.id), String(id));
      } else {
        unlinked += 1;
        unlinkedIds.push(String(item.id));
      }
    }
    // פריט שלא חזר (נמחק, או בבורד אחר) — אין מה לסנכרן ממנו.
    unlinked += part.filter((id) => !found.has(id)).length;
  }
  return { records, unlinked, byItem, unlinkedIds };
}

// ── הליבה המשותפת: פריטים שהשתנו ב-Monday בבורד אחד ← הרשומות שלהם ← סנכרון בשני הכיוונים, בלי יצירת פריטים. ──
// משמשת את הריצה המתוזמנת ואת ההתראות (webhook / משיכה מ-n8n), לפי אותם כללים של הכפתור (syncRecords).
// full: הבורד כולו (היומן הגיע למגבלה). extra: רשומות נוספות (ניסיון חוזר אחרי שגיאה). יותר מ-narrowMax — הבורד כולו.
// מחזירה: out — סיכום לבורד; res — התוצאה המלאה (לשרת בלבד: כוללת את הרשומות שנכתבו); writes — מה שנכתב ל-Base44;
// byItem — הרשומה של כל פריט (ריק כשנקרא הבורד כולו).
export async function syncChangedItems(service, t, store, itemIds, { full = false, extra = [], started = Date.now(), config = MONDAY_TICK } = {}) {
  const out = { items: itemIds.length, records: 0, synced: 0, failed: 0, notAttempted: 0, toBase44: 0, toMonday: 0, unlinked: 0, full: false };
  let res = null;
  let byItem = new Map();
  let unlinkedStatus = null;
  if (full || itemIds.length > config.narrowMax) {
    // יותר מדי שינויים: הבורד כולו, בשני הכיוונים, בלי יצירת פריטים.
    out.full = true;
    res = await syncBoard(service, t.key, { creates: false, started });
    out.records = (res.results || []).length;
  } else {
    const linked = await recordsOfItems(t, store, itemIds);
    byItem = linked.byItem;
    out.unlinked = linked.unlinked;
    const records = new Set(linked.records);
    for (const id of extra) records.add(String(id));
    const ids = [...records];
    out.records = ids.length;
    // פריט לא מקושר (החלטה 18): רק "סטטוס סנכרון" שלו. כשל כאן לא עוצר את הסנכרון של הפריטים המקושרים.
    if (linked.unlinkedIds.length) {
      try {
        unlinkedStatus = await syncUnlinkedItems(service, t.key, linked.unlinkedIds);
      } catch (error) {
        unlinkedStatus = { results: [], waiting: 0, error: String(error?.message || error).slice(0, 300) };
      }
    }
    if (ids.length > config.narrowMax) {
      out.full = true;
      res = await syncBoard(service, t.key, { creates: false, started });
    } else if (ids.length) {
      // הפריטים שהשתנו נקראים יחד עם הפריטים שבזיכרון — כך העתק של פריט מקושר (החלטה 2) מזוהה ומתנתק.
      res = await syncRecords(service, t.key, ids, { pull: true, creates: false, started, items: [...byItem.keys()] });
    }
  }
  const writes = [];
  if (res) {
    boardSummary(out, res);
    for (const r of res.records || res.results || []) writes.push(...(r.writes || []));
  }
  return { out, res, writes, byItem, unlinkedStatus };
}

// רשומות עם שגיאה פתוחה, שהניסיון האחרון שלהן ישן מ-retryAfterMs. משוב שנשארו לו קבצים להעלות — ממשיך בכל ריצה.
const goesOn = (r) => String(r.last_error).startsWith(MONDAY_FEEDBACK.moreText);
function retryRecords(store, now, config) {
  const due = store.rows
    .filter((r) => r.last_error && (goesOn(r) || (Date.parse(r.error_at || "") || 0) <= now - config.retryAfterMs))
    // הישנות קודם: כשיש יותר מ-retryMax שגיאות שנשארות, כולן מגיעות לתורן.
    .sort((a, b) => String(a.error_at || "").localeCompare(String(b.error_at || "")))
    .map((r) => String(r.record_id));
  return [...new Set(due)].slice(0, config.retryMax);
}

function boardSummary(out, res) {
  for (const r of res.records || res.results || []) {
    const status = r.status === "written" ? "synced" : r.status;
    if (status === "synced" || status === "created") out.synced += 1;
    if (status === "failed" || r.extraError) out.failed += 1;
    if (status === "not_attempted") out.notAttempted += 1;
    out.toBase44 += (r.pulled || []).length;
    out.toMonday += (r.pushed || []).length;
  }
}

// ── רשת ביטחון לסנכרון בשמירה (דוח החריגות, 29.12). ──
// הסנכרון בשמירה רץ ברקע. אם הוא נעצר באמצע (מגבלת קצב של Base44, זמן) — לא נשאר סימן, ושום דבר לא מנסה שוב.
// כאן: רשומות שנשמרו ב-Base44 בחלון [fromMs, toMs] ← אירועים כמו בשמירה. רשומה שכבר מסונכרנת נקראת בלי כתיבה.
export async function recentSaves(service, fromMs, toMs, config = MONDAY_TICK.saves) {
  const events = [];
  let capped = false;
  for (const entity of config.entities) {
    const page = await service.entities[entity].filter({}, { sort: "-updated_date", limit: config.perEntity });
    const rows = rowsOf(page)
      .map((r) => ({ r, at: Date.parse(r.updated_date || "") || 0 }))
      .sort((a, b) => b.at - a.at);
    const inWindow = rows.filter(({ at }) => at >= fromMs && at <= toMs);
    // הדף מלא וגם הרשומה הישנה בו עדיין בחלון: ייתכן שיש עוד. נרשם בסיכום.
    if (rows.length >= config.perEntity && rows.length && rows[rows.length - 1].at >= fromMs) capped = true;
    for (const { r } of inWindow) {
      const id = String(r.id);
      events.push({ entity, id, record: { ...r, id }, before: {}, isCreate: false, touched: WATCHED[entity].filter((f) => f !== "id") });
    }
  }
  return { events, capped };
}

export async function runTick(service0, { now = Date.now(), config = MONDAY_TICK, auto = MONDAY_AUTO } = {}) {
  const service = steadyService(service0);
  const started = Date.now();
  if (!config.enabled) return { status: "off" };
  // בהשבתה לא נוגעים בסימן של הריצה: אחרי ההפעלה היא ממשיכה מהזמן שבו נעצרה.
  const pause = await pauseState(service);
  if (!pause) return { status: "unavailable", problems: [PAUSE_UNKNOWN_TEXT] };
  if (pause.scopes[MONDAY_PAUSE.all]?.on) return { status: "paused" };
  const E = service.entities[MONDAY_SYNC.itemEntity];
  const row = await tickRow(E);
  const state = readState(row);
  const last = Date.parse(row?.synced_at || "") || 0;
  if (row && now - last < guardMs(config.everyMin * 60 * 1000)) return { status: "too_soon", startedAt: row.synced_at };

  // תפיסת הריצה: זמן ההתחלה נשמר מיד, כך שקריאה נוספת בזמן הריצה נדחית.
  const startedAt = iso(now);
  const claim = { board_key: TICK_KEY, record_id: TICK_KEY, synced_at: startedAt };
  const marker = row ? await E.update(row.id, claim) : await E.create({ ...claim, memory: JSON.stringify({ v: 1 }) });
  const markerId = marker?.id || row?.id;

  const okAt = Date.parse(state.okAt || "") || 0;
  let from = okAt ? okAt - config.overlapMs : now - config.firstWindowMs;
  const capped = from < now - config.maxWindowMs;
  if (capped) from = now - config.maxWindowMs;

  const keys = auto.order.filter((k) => {
    if (!config.boards[k] || isBoardPaused(pause, k)) return false;
    try {
      syncSetup(k);
      return true;
    } catch {
      return false;
    }
  });
  const summary = {};
  const problems = [];
  const writes = [];
  let advance = true;
  let events = 0;
  try {
    const setups = new Map(keys.map((k) => [k, syncSetup(k)]));
    const changed = keys.length
      ? await listChangedItems(keys.map((k) => setups.get(k).push.boardId), iso(from), { limit: config.logLimit, withMe: config.ignoreOwnEvents })
      : { byBoard: new Map(), truncated: new Set(), events: 0 };
    events = changed.events;
    for (const key of keys) {
      const t = setups.get(key);
      const itemIds = [...(changed.byBoard.get(t.push.boardId) || [])];
      summary[key] = { items: itemIds.length, records: 0, synced: 0, failed: 0, notAttempted: 0, toBase44: 0, toMonday: 0, unlinked: 0, full: false };
      try {
        const store = await openItemStore(service, key);
        const retry = retryRecords(store, now, config);
        const done = await syncChangedItems(service, t, store, itemIds, { full: changed.truncated.has(t.push.boardId), extra: retry, started: now, config });
        summary[key] = done.out;
        writes.push(...done.writes);
        if (done.out.notAttempted) advance = false;
      } catch (error) {
        // היומן כבר נקרא; הבורד הזה ינוסה שוב בריצה הבאה (הזמן לא מתקדם).
        advance = false;
        summary[key].error = errText(error);
        problems.push(`${key}: ${summary[key].error}`);
      }
    }
  } catch (error) {
    // היומן לא נקרא (למשל Monday לא זמין) — לא נעשה כלום, והריצה הבאה תקרא מאותו זמן.
    advance = false;
    problems.push(`יומן הפעילות: ${errText(error)}`);
  }

  // מה שנמשך ל-Base44 — גם לבורדים האחרים (בבורד שממנו הגיע אין מה לשנות: הזיכרון כבר מעודכן).
  let propagated = 0;
  if (writes.length) {
    const evs = writes.map((w) => ({ entity: w.entity, id: w.id, record: { ...(w.record || {}), id: w.id }, before: {}, isCreate: false, touched: w.fields }));
    try {
      const res = await runEvents(service, evs, { ...auto, createsOnSave: false });
      propagated = res.reduce((n, r) => n + (r.records || []).filter((x) => x.status === "synced").length, 0);
      for (const r of res) if (r.error) problems.push(`${r.board}: ${r.error}`);
    } catch (error) {
      problems.push(`העברה לבורדים האחרים: ${errText(error)}`);
    }
  }

  // 4. רשת הביטחון: מה שנשמר ב-Base44 בחלון ← סנכרון לפי כללי השמירה (כולל יצירת פריט).
  let saves = null;
  if (config.saves?.enabled) {
    const sv = config.saves;
    const toMs = now - sv.settleMs;
    const fromMs = Math.max(from - sv.settleMs, now - sv.maxWindowMs);
    saves = { from: iso(fromMs), to: iso(toMs), records: 0, synced: 0, created: 0, failed: 0, capped: false };
    try {
      const recent = await recentSaves(service, fromMs, toMs, sv);
      saves.records = recent.events.length;
      saves.capped = recent.capped;
      if (recent.events.length) {
        const res = await runEvents(service, recent.events, auto);
        for (const r of res) {
          for (const x of r.records || []) {
            if (x.status === "synced") saves.synced += 1;
            if (x.status === "created") saves.created += 1;
            if (x.status === "failed" || x.extraError) saves.failed += 1;
          }
          if (r.error) problems.push(`${r.board}: ${r.error}`);
        }
      }
    } catch (error) {
      // החלון לא נבדק — הזמן לא מתקדם, והריצה הבאה תבדוק אותו שוב.
      advance = false;
      problems.push(`שמירות ב-Base44: ${errText(error)}`);
    }
  }

  // 5. השלמה אחרי השבתה, לבורדים שהדפדפן שהפעיל אותם לא סיים.
  let catchUps = [];
  try {
    const done = await runCatchUps(service);
    catchUps = done.steps;
    if (done.error) problems.push(`השלמה אחרי השבתה: ${done.error}`);
    for (const c of catchUps) if (c.error) problems.push(`השלמה אחרי השבתה, ${c.board}: ${c.error}`);
  } catch (error) {
    problems.push(`השלמה אחרי השבתה: ${errText(error)}`);
  }

  // 6. הכתובת בקישורים הקיימים. אחרי כל השאר, ורק כשנשאר זמן.
  const links = await refreshLinkAddresses(keys.map((key) => ({ key, push: syncSetup(key).push })), state.links, { started, now });
  problems.push(...links.problems);

  const status = problems.length ? (advance ? "partial" : "failed") : "ok";
  const next = { v: 1, okAt: advance ? startedAt : state.okAt || null, status, ...(Object.keys(links.state).length && { links: links.state }), summary: { from: iso(from), capped, events, propagated, saves, boards: summary, ...(catchUps.length && { catchUps }), ...(Object.keys(links.boards).length && { links: links.boards }) } };
  const patch = { memory: JSON.stringify(next), last_error: problems.length ? problems.join(" · ").slice(0, 1000) : null, error_at: problems.length ? startedAt : null };
  if (markerId) await E.update(markerId, patch).catch(() => null);
  return { status, from: iso(from), capped, events, propagated, saves, boards: summary, catchUps, links: links.boards, problems };
}
