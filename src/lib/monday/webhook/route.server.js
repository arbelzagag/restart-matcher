// החיבור של הטיפול בהתראה לשרת: קריאת הסודות, קריאת הבקשה, שמירה ביומן והעברה ברשת.
// מהכותרות נקראות רק כותרת המפתח והגודל. לא מעבירים, לא שומרים ולא מחזירים כותרות של הבקשה הנכנסת
// (הן כוללות הרשאה של האפליקציה). גם הכתובת המלאה לא נשמרת, כי המפתח בתוכה.
import { secrets } from "base44:runtime";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { handleWebhook } from "@/lib/monday/webhook/handle";
import { parseKeys } from "@/lib/monday/webhook/keys";

// מקור המפתחות וכתובת ההעברה. כשיהיה פאנל שליטה, מחליפים רק את הפונקציה הזו.
export function webhookSetup(config = MONDAY_WEBHOOK) {
  return {
    keys: parseKeys(secrets.get(config.keysSecret), config.minKeyLength),
    forwardUrl: String(secrets.get(config.forwardSecret) ?? "").trim(),
  };
}

const rowsOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []);

// ניקוי היומן: נשארות רק ההתראות האחרונות. כשל בניקוי לא מכשיל את השמירה, והוא ינסה שוב בהתראה הבאה.
export async function trimWebhookLog(service, keep = MONDAY_WEBHOOK.log.keep) {
  const E = service.entities.MondayWebhookEvent;
  try {
    const rows = rowsOf(await E.list("-received_at", keep + 30));
    for (const row of rows.slice(keep)) await E.delete(row.id).catch(() => null);
  } catch {
    // ינסה שוב בפעם הבאה.
  }
}

// שמירה ביומן, ואחריה ניקוי.
export async function logWebhookEvent(service, entry, keep = MONDAY_WEBHOOK.log.keep) {
  await service.entities.MondayWebhookEvent.create(entry);
  await trimWebhookLog(service, keep);
}

async function forwardJson(url, text, timeoutMs) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: text,
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// המפתח: מהכתובת (?key=, כי Monday לא שולח כותרות), או מהכותרת.
function tokenOf(request, config) {
  const fromHeader = request.headers.get(config.tokenHeader);
  if (fromHeader) return fromHeader;
  try {
    return new URL(request.url).searchParams.get(config.tokenParam);
  } catch {
    return null;
  }
}

export async function mondayWebhook(request, context, config = MONDAY_WEBHOOK) {
  const declaredLength = request.headers.get("content-length");
  const tooLarge = Number(declaredLength) > config.maxBodyBytes;
  const bodyText = tooLarge ? "" : await request.text();
  const { status, body } = await handleWebhook({ token: tokenOf(request, config), bodyText, declaredLength }, webhookSetup(config), config, {
    log: (entry) => logWebhookEvent(context.getBase44().asServiceRole, entry, config.log.keep),
    forward: (to, text) => forwardJson(to, text, config.forwardTimeoutMs),
    now: () => new Date().toISOString(),
  });
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
