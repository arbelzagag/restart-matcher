// ── מצב ה-webhook מ-Monday והיומן שלו. למנהל בלבד. ──
// המצב: רק כמה מפתחות מוגדרים ולאיזה שרת מועבר ה-JSON. המפתחות עצמם וכתובת ההעברה המלאה לא יוצאים מהשרת.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { webhookSetup } from "@/lib/monday/webhook/route.server";
import { getKeyUser } from "@/lib/monday/client.server";

const forbidden = () => Object.assign(new Error("Forbidden"), { status: 403 });
const rowsOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []);
const errText = (error) => String(error?.message || error).slice(0, 200);

const httpsHost = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.host : null;
  } catch {
    return null;
  }
};

export const mondayWebhookStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw forbidden();
    const { keys, forwardUrl } = webhookSetup();
    return {
      keys: keys.length,
      forwardHost: httpsHost(forwardUrl),
      forwardSet: Boolean(forwardUrl),
      boards: MONDAY_WEBHOOK.boards.length,
    };
  });

// ההתראות האחרונות ביומן, ומי מחזיק את מפתח ה-API (כדי לזהות התראות שנוצרו מהכתיבה של הסנכרון).
// כשל בקריאת המשתמש לא מכשיל את היומן.
export const mondayWebhookEvents = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw forbidden();
    const service = context.getBase44().asServiceRole;
    const [rows, keyUser] = await Promise.all([
      service.entities.MondayWebhookEvent.list("-received_at", MONDAY_WEBHOOK.log.show).then(rowsOf),
      getKeyUser().then(
        (user) => ({ user, error: null }),
        (error) => ({ user: null, error: errText(error) }),
      ),
    ]);
    const events = rows.map((r) => ({
      id: String(r.id),
      receivedAt: r.received_at ?? null,
      type: r.event_type ?? null,
      boardId: r.board_id ?? null,
      itemId: r.item_id ?? null,
      columnId: r.column_id ?? null,
      userId: r.user_id ?? null,
      subscriptionId: r.subscription_id ?? null,
      retry: r.is_retry === true,
      outcome: r.outcome ?? null,
      payload: r.payload ?? null,
    }));
    return { events, keyUser: keyUser.user, keyUserError: keyUser.error };
  });
