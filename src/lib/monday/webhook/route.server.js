// החיבור של הטיפול בהתראה לשרת: קריאת הסודות, קריאת הבקשה, והעברה ברשת.
// מהכותרות נקראות רק כותרת המפתח והגודל. לא מעבירים, לא שומרים ולא מחזירים כותרות של הבקשה הנכנסת
// (הן כוללות הרשאה של האפליקציה).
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

export async function mondayWebhook(request, config = MONDAY_WEBHOOK) {
  const declaredLength = request.headers.get("content-length");
  const tooLarge = Number(declaredLength) > config.maxBodyBytes;
  const bodyText = tooLarge ? "" : await request.text();
  const { status, body } = await handleWebhook(
    { token: request.headers.get(config.tokenHeader), bodyText, declaredLength },
    webhookSetup(config),
    config,
    (to, text) => forwardJson(to, text, config.forwardTimeoutMs),
  );
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
