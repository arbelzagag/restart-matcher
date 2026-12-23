// ── מצב ה-webhook מ-Monday. למנהל בלבד. ──
// מחזיר רק כמה מפתחות מוגדרים ולאיזה שרת מועבר ה-JSON. המפתחות עצמם וכתובת ההעברה המלאה לא יוצאים מהשרת.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { webhookSetup } from "@/lib/monday/webhook/route.server";

const forbidden = () => Object.assign(new Error("Forbidden"), { status: 403 });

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
