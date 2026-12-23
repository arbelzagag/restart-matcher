// הטיפול בהתראה מ-Monday. טהור: מקבל את הבקשה כנתונים, ופונקציית העברה מבחוץ (כדי שאפשר לבדוק בלי רשת).
// לא כותב לשום מקום ולא עושה שום פעולה על סמך ההתראה — רק עונה ל-Monday ומעביר את ה-JSON.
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

// req: { token, bodyText, declaredLength }. setup: { keys, forwardUrl }. forward(url, text) → true / false.
export async function handleWebhook(req, setup, config, forward) {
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
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return json(400, { error: "invalid_json" });

  // אימות הכתובת כש-webhook נוצר ב-Monday: מחזירים את אותו ערך, ולא מעבירים.
  if (typeof payload.challenge === "string") return json(200, { challenge: payload.challenge });

  const boardId = String(payload.event?.boardId ?? "");
  if (!config.boards.includes(boardId)) return json(200, { ok: true, forwarded: false, reason: "board" });
  if (!isHttps(setup.forwardUrl)) return json(503, { error: "forward_not_configured" });

  // ה-JSON עובר כמו שהתקבל. רק אם הוסתרו פרטי בנק — עובר אחרי ההסתרה.
  const { payload: out, changed } = redactPayload(payload, config.redact);
  const ok = await forward(setup.forwardUrl, changed ? JSON.stringify(out) : req.bodyText);
  // כשההעברה נכשלת עונים בשגיאה, כדי ש-Monday ישלח שוב.
  return ok ? json(200, { ok: true, forwarded: true }) : json(502, { error: "forward_failed" });
}
