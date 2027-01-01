// ── ריצה ברקע מכל מסך (רכיב זמני, 29.12): שתי הפעולות בשרת. למנהל בלבד. ──
// התשובה לדפדפן: מצב ומספרים בלבד — בלי שמות, ערכים או תוכן התראות.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { MONDAY_BACKGROUND } from "@/lib/monday/background";
import { claimPoll } from "@/lib/monday/background.server";
import { pollWebhookEvents } from "@/lib/monday/webhook/poll.server";
import { runTick } from "@/lib/monday/sync/tick.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const forbidden = () => Object.assign(new Error("Forbidden"), { status: 403 });
const adminService = (context) => {
  if (context.user.role !== "admin") throw forbidden();
  return steadyService(context.getBase44().asServiceRole);
};

// משיכה אחת מ-n8n, אם אף אחד לא משך זה עתה.
export const mondayBackgroundPoll = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    if (!MONDAY_BACKGROUND.enabled) return { status: "off" };
    if (!(await claimPoll(service))) return { status: "too_soon" };
    const res = await pollWebhookEvents(service);
    if (!res.configured) return { status: "not_configured" };
    return { status: "ok", logged: res.logged || 0, events: res.sync?.events || 0, failed: res.sync?.failed || 0 };
  });

// הסנכרון הרגיל (מה שה-Workflow יעשה אחרי שהקוד יגיע ל-main). לריצה יש הגנה משלה: מוקדם מדי אחרי הקודמת — "too_soon".
export const mondayBackgroundTick = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    if (!MONDAY_BACKGROUND.enabled) return { status: "off" };
    const res = await runTick(service);
    return { status: res.status, events: res.events || 0 };
  });
