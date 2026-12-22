// כתובת שמאנדי קורא אליה בכל שינוי בבורד «מכירת הרצאות» או בבורד המרצים (webhook).
// הבקשה מאומתת במפתח שבכתובת (נגזר מהמפתח של Monday). תוכן האירוע לא נלקח כמו שהוא:
// רק מזהה הפריט, והפריט עצמו נקרא מחדש ממאנדי לפני שמשהו משתנה במערכת.
import { createFileRoute } from "@tanstack/react-router";
import { webhookKey } from "@/lib/monday/client.server";
import { handleSalesEvent } from "@/lib/monday/sales-sync.server";
import { handleLecturerEvent } from "@/lib/monday/lecturer-sync.server";
import { LECTURERS_BOARD_ID } from "@/lib/monday/boards";
import { liveSync } from "@/lib/monday/live";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// השוואה בזמן קבוע — לא מדליפה כמה תווים מהמפתח נכונים.
function sameKey(a, b) {
  const x = String(a || "");
  const y = String(b || "");
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

export async function handleMondayWebhook({ request, context }) {
  const key = new URL(request.url).searchParams.get("key");
  const expected = await webhookKey().catch(() => null);
  if (!expected || !sameKey(key, expected)) return json({ error: "unauthorized" }, 401);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "bad request" }, 400);
  // אימות הכתובת כשה-webhook נוצר: מאנדי מצפה לקבל את ה-challenge בחזרה.
  if (body.challenge) return json({ challenge: String(body.challenge).slice(0, 500) });
  // עדכונים נכנסים כבויים זמנית — עונים מיד, בלי שום קריאה ל-Base44 (מאנדי לא ישלח שוב).
  if (!liveSync.inbound) return json({ ok: true, status: "paused" });
  try {
    const event = body.event || {};
    const handle = String(event.boardId || "") === LECTURERS_BOARD_ID ? handleLecturerEvent : handleSalesEvent;
    const result = await handle(context.getBase44().asServiceRole, event);
    return json({ ok: true, status: result.status });
  } catch (error) {
    console.error("[monday-webhook] failed", String(error?.message || error));
    // 200 גם בכשל: מאנדי לא שולח שוב ושוב. הכפתור «סנכרון עם מאנדי» משלים כל מה שפוספס.
    return json({ ok: false });
  }
}

export const Route = createFileRoute("/api/monday-webhook")({
  server: { handlers: { POST: handleMondayWebhook } },
});
