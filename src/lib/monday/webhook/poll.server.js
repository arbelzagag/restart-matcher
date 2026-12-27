// משיכת התראות מ-n8n בשרת: קריאת הסודות, GET להתראות, שמירה ביומן, ניקוי, ו-POST לאותה כתובת עם התוצאה של כל שורה.
// n8n מסמן כל שורה שנשלחה כנקראה, ושומר את התוצאה (הצליח או לא, ושגיאה אם הייתה), כדי שאפשר יהיה לעבור על הכשלים.
// הכתובת והמפתח לא יוצאים מהשרת, וגם לא נכנסים להודעות שגיאה (המפתח בכותרת, והכתובת עצמה היא הרשאה).
import { secrets } from "base44:runtime";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { MONDAY_WEBHOOK_POLL } from "@/lib/monday/webhook/poll-config";
import { entryKey } from "@/lib/monday/webhook/handle";
import { processPolledRows } from "@/lib/monday/webhook/poll";
import { trimWebhookLog } from "@/lib/monday/webhook/route.server";

const rowsOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []);
const fail = (message) => Object.assign(new Error(message), { status: 502 });

const httpsUrl = (value) => {
  try {
    const u = new URL(String(value ?? "").trim());
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
};

// מקור הכתובת והמפתח. כשיהיה פאנל שליטה, מחליפים רק את הפונקציה הזו.
export function pollSetup(poll = MONDAY_WEBHOOK_POLL) {
  const raw = String(secrets.get(poll.urlSecret) ?? "").trim();
  const url = httpsUrl(raw);
  return { url: url ? url.toString() : null, host: url ? url.host : null, urlSet: Boolean(raw), key: String(secrets.get(poll.keySecret) ?? "").trim() };
}

// קריאת ה-GET. n8n מחזיר מערך שורות (או שורה אחת כאובייקט).
export async function fetchPolledRows(setup, poll = MONDAY_WEBHOOK_POLL) {
  let res;
  try {
    res = await fetch(setup.url, {
      method: "GET",
      headers: { [poll.header]: setup.key, Accept: "application/json" },
      signal: AbortSignal.timeout(poll.timeoutMs),
    });
  } catch (error) {
    throw fail(error?.name === "TimeoutError" ? "n8n לא ענה בזמן" : "אין חיבור ל-n8n");
  }
  if (!res.ok) throw fail(`n8n החזיר שגיאה ${res.status}`);
  const text = await res.text();
  if (new TextEncoder().encode(text).length > poll.maxResponseBytes) throw fail("התשובה של n8n גדולה מדי");
  let data;
  try {
    data = JSON.parse(text || "[]");
  } catch {
    throw fail("התשובה של n8n אינה JSON");
  }
  return Array.isArray(data) ? data : data && typeof data === "object" ? [data] : [];
}

// התוצאות חזרה ל-n8n: POST לאותה כתובת, עם אותו מפתח. מחזיר שגיאה כטקסט, או null.
export async function sendPollResults(setup, results, poll = MONDAY_WEBHOOK_POLL) {
  try {
    const res = await fetch(setup.url, {
      method: "POST",
      headers: { [poll.header]: setup.key, "Content-Type": "application/json" },
      body: JSON.stringify({ results }),
      signal: AbortSignal.timeout(poll.timeoutMs),
    });
    return res.ok ? null : `n8n החזיר שגיאה ${res.status}`;
  } catch (error) {
    return error?.name === "TimeoutError" ? "n8n לא ענה בזמן" : "אין חיבור ל-n8n";
  }
}

// משיכה אחת: מה כבר ביומן (לזיהוי כפולות), קריאה מ-n8n, שמירה, ניקוי אם נוסף משהו, ודיווח התוצאות ל-n8n.
// כשל בדיווח לא מכשיל את המשיכה: השורות נשארות ב-n8n כנקראו בלי תוצאה, ואפשר לראות אותן שם.
export async function pollWebhookEvents(service, { config = MONDAY_WEBHOOK, poll = MONDAY_WEBHOOK_POLL, fetchRows = fetchPolledRows, sendResults = sendPollResults, now = () => new Date().toISOString() } = {}) {
  const setup = pollSetup(poll);
  if (!setup.url || !setup.key) return { configured: false, urlSet: setup.urlSet, urlValid: Boolean(setup.url), keySet: Boolean(setup.key) };
  const E = service.entities.MondayWebhookEvent;
  const recent = rowsOf(await E.list("-received_at", config.log.keep + 30));
  const rows = await fetchRows(setup, poll);
  const { results, ...summary } = await processPolledRows(rows, config, {
    log: (entry) => E.create(entry),
    now,
    seen: recent.map(entryKey).filter(Boolean),
  });
  if (summary.logged + summary.otherBoard + summary.challenge > 0) await trimWebhookLog(service, config.log.keep);
  const reportError = results.length ? await sendResults(setup, results, poll) : null;
  return { configured: true, at: now(), ...summary, reported: results.length && !reportError ? results.length : 0, reportError };
}
