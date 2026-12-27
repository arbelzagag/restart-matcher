// משיכת התראות מ-n8n בשרת: קריאת הסודות, קריאת ה-GET, שמירה ביומן וניקוי.
// הכתובת והמפתח לא יוצאים מהשרת, וגם לא נכנסים להודעות שגיאה (המפתח בכותרת, והכתובת עצמה היא הרשאה).
// שימו לב: n8n מוחק את ההתראות ברגע שהוא שולח אותן. אם השמירה ביומן נכשלת, ההתראה נשארת רק ביומן ההרצות של n8n.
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

// משיכה אחת: מה כבר ביומן (לזיהוי כפולות), קריאה מ-n8n, שמירה, וניקוי אם נוסף משהו.
export async function pollWebhookEvents(service, { config = MONDAY_WEBHOOK, poll = MONDAY_WEBHOOK_POLL, fetchRows = fetchPolledRows, now = () => new Date().toISOString() } = {}) {
  const setup = pollSetup(poll);
  if (!setup.url || !setup.key) return { configured: false, urlSet: setup.urlSet, urlValid: Boolean(setup.url), keySet: Boolean(setup.key) };
  const E = service.entities.MondayWebhookEvent;
  const recent = rowsOf(await E.list("-received_at", config.log.keep + 30));
  const rows = await fetchRows(setup, poll);
  const summary = await processPolledRows(rows, config, {
    log: (entry) => E.create(entry),
    now,
    seen: recent.map(entryKey).filter(Boolean),
  });
  if (summary.logged + summary.otherBoard + summary.challenge > 0) await trimWebhookLog(service, config.log.keep);
  return { configured: true, at: now(), ...summary };
}
