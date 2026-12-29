// הטיפול בהתראה מ-Monday. טהור: מקבל את הבקשה כנתונים, ואת השמירה ביומן ואת ההעברה מבחוץ (כדי שאפשר לבדוק בלי רשת).
// שלב 1: רק עונה ל-Monday, שומר את ההתראה ביומן ומעביר את ה-JSON אם הוגדרה כתובת. שום פעולה על סמך ההתראה.
import { tokenMatches } from "@/lib/monday/webhook/keys";

const json = (status, body) => ({ status, body });

// פרטי בנק: הערך בעמודת הבנק מוחלף בסימון — גם בהתראת שינוי (value / previousValue) וגם ביצירת פריט (columnValues).
export function redactPayload(payload, rules = []) {
  const event = payload?.event;
  if (!event || typeof event !== "object") return { payload, changed: false };
  let changed = false;
  const next = { ...event };
  for (const rule of rules) {
    if (String(event.boardId ?? "") !== String(rule.board)) continue;
    if (event.columnId === rule.column) {
      for (const k of ["value", "previousValue"]) {
        if (next[k] !== undefined && next[k] !== null) {
          next[k] = rule.marker;
          changed = true;
        }
      }
    }
    if (next.columnValues && typeof next.columnValues === "object" && rule.column in next.columnValues) {
      next.columnValues = { ...next.columnValues, [rule.column]: rule.marker };
      changed = true;
    }
  }
  return changed ? { payload: { ...payload, event: next }, changed } : { payload, changed: false };
}

const isHttps = (url) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

const idText = (v) => (v === undefined || v === null || v === "" ? null : String(v).slice(0, 100));

// שורת היומן מתוך ההתראה. מזהה הפריט מגיע ב-pulseId (שינוי עמודה, שם, העברה, יצירה) או ב-itemId (ארכוב, מחיקה, שחזור).
// payloadText: ה-JSON אחרי הסתרת פרטי בנק, או null (בורד שאינו ברשימה — נשמרים רק המזהים).
export function logEntry(payload, { outcome, payloadText = null, receivedAt, payloadChars }) {
  const e = payload?.event && typeof payload.event === "object" ? payload.event : {};
  return {
    received_at: receivedAt,
    event_type: outcome === "challenge" ? "challenge" : idText(e.type),
    board_id: idText(e.boardId),
    item_id: idText(e.pulseId ?? e.itemId),
    column_id: idText(e.columnId),
    user_id: idText(e.userId),
    subscription_id: idText(e.subscriptionId),
    trigger_uuid: idText(e.triggerUuid),
    is_retry: e.isRetry === true,
    outcome,
    payload: payloadText === null ? null : String(payloadText).slice(0, payloadChars),
  };
}

// req: { token, bodyText, declaredLength }. setup: { keys, forwardUrl }.
// deps: { log(entry) → Promise, forward(url, text) → true / false, now() → ISO }.
export async function handleWebhook(req, setup, config, deps) {
  if (!setup.keys?.length) return json(503, { error: "not_configured" });
  if (!(await tokenMatches(req.token, setup.keys))) return json(401, { error: "unauthorized" });
  if (Number(req.declaredLength) > config.maxBodyBytes || new TextEncoder().encode(req.bodyText ?? "").length > config.maxBodyBytes) {
    return json(413, { error: "too_large" });
  }
  let payload;
  try {
    payload = JSON.parse(req.bodyText);
  } catch {
    return json(400, { error: "invalid_json" });
  }
  return processPayload(payload, req.bodyText, setup.forwardUrl, config, deps);
}

// ההתראה אחרי הקריאה והאימות: אותו טיפול גם להתראה שהגיעה ישירות וגם להתראה שנמשכה מ-n8n.
// text: ה-JSON כפי שהתקבל. forwardUrl: כתובת העברה (ריק = בלי העברה).
export async function processPayload(payload, text, forwardUrl, config, deps) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return json(400, { error: "invalid_json" });
  const entry = (outcome, payloadText) => logEntry(payload, { outcome, payloadText, receivedAt: deps.now(), payloadChars: config.log.payloadChars });

  // אימות הכתובת כש-webhook נוצר ב-Monday: מחזירים את אותו ערך. נרשם ביומן, אבל כשל ברישום לא מכשיל את האימות.
  if (typeof payload.challenge === "string") {
    await Promise.resolve()
      .then(() => deps.log(entry("challenge", null)))
      .catch(() => null);
    return json(200, { challenge: payload.challenge });
  }
  if (!payload.event || typeof payload.event !== "object") return json(200, { ok: true, logged: false, reason: "no_event" });

  // בורד שאינו ברשימה: נשמרים רק המזהים, בלי התוכן.
  const boardId = String(payload.event.boardId ?? "");
  if (!config.boards.includes(boardId)) {
    await Promise.resolve()
      .then(() => deps.log(entry("other_board", null)))
      .catch(() => null);
    return json(200, { ok: true, logged: false, reason: "board" });
  }

  // פרטי בנק מוסתרים לפני השמירה ולפני ההעברה. בלי פרטי בנק — הטקסט עובר כמו שהתקבל.
  const { payload: out, changed } = redactPayload(payload, config.redact);
  const saved = changed ? JSON.stringify(out) : text;
  try {
    await deps.log(entry("logged", saved));
  } catch {
    // לא נשמר: עונים בשגיאה, כדי ש-Monday ישלח שוב (פעם בדקה, עד 30 דקות).
    return json(500, { error: "log_failed" });
  }
  // ההעברה היא ערוץ צד (לבדיקות): כשל בה לא מכשיל את ההתראה.
  const forwarded = isHttps(forwardUrl) ? await Promise.resolve(deps.forward(forwardUrl, saved)).catch(() => false) : null;
  return json(200, { ok: true, logged: true, forwarded });
}

// מפתח לזיהוי התראה כפולה: מזהה ההתראה של Monday (triggerUuid) יחד עם הבורד, הפריט, העמודה והסוג.
// שליחה חוזרת של Monday נושאת את אותו מזהה. בלי מזהה התראה אין מפתח, וההתראה לא נחשבת כפולה.
function eventKeyOf(trigger, board, item, column, type) {
  const t = idText(trigger);
  if (!t) return null;
  return [t, idText(board), idText(item), idText(column), idText(type)].map((v) => v ?? "").join("|");
}

export function payloadKey(payload) {
  const e = payload?.event && typeof payload.event === "object" ? payload.event : null;
  return e ? eventKeyOf(e.triggerUuid, e.boardId, e.pulseId ?? e.itemId, e.columnId, e.type) : null;
}

// אותו מפתח, משורה שכבר נשמרה ביומן.
export const entryKey = (row) => eventKeyOf(row?.trigger_uuid, row?.board_id, row?.item_id, row?.column_id, row?.event_type);
