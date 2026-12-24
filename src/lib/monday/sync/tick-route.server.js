// הכתובת שה-Workflow המתוזמן קורא לה. ציבורית (כמו כל route), ולכן: בלי קלט, השרת אוכף מרווח מינימלי בין ריצות,
// והתשובה היא סטטוס קצר בלבד (מספרים, בלי שמות ובלי ערכים). אם הסוד MondaySyncTickKey מוגדר — נדרש בכותרת x-api-key.
// לא מעבירים, לא שומרים ולא מחזירים כותרות של הבקשה הנכנסת (הן כוללות הרשאה של האפליקציה).
import { secrets } from "base44:runtime";
import { parseKeys, tokenMatches } from "@/lib/monday/webhook/keys";
import { MONDAY_TICK } from "@/lib/monday/sync/config";
import { runTick } from "@/lib/monday/sync/tick.server";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const errText = (error) => String(error?.message || error).slice(0, 200);

export async function mondaySyncTick(request, context, config = MONDAY_TICK) {
  const keys = parseKeys(secrets.get(config.keySecret), 32);
  if (keys.length && !(await tokenMatches(request.headers.get("x-api-key"), keys))) return json({ ok: false, error: "unauthorized" }, 401);
  try {
    const service = context.getBase44().asServiceRole;
    const res = await runTick(service, { config });
    const boards = Object.fromEntries(
      Object.entries(res.boards || {}).map(([k, b]) => [k, { items: b.items, records: b.records, synced: b.synced, failed: b.failed, toBase44: b.toBase44, toMonday: b.toMonday, unlinked: b.unlinked, full: b.full, error: b.error ? true : undefined }]),
    );
    return json({ ok: res.status === "ok" || res.status === "too_soon" || res.status === "off", status: res.status, events: res.events, propagated: res.propagated, boards });
  } catch (error) {
    return json({ ok: false, status: "error", error: errText(error) }, 500);
  }
}
