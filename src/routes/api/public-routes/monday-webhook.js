// ── כתובת ציבורית ל-webhook מ-Monday. ──
// תחת /api/public-routes/ כי רק שם התצוגה המקדימה של Base44 מקבלת קריאות מבחוץ (בלי התחברות).
// מוגנת במפתח בכותרת x-api-key. מעבירה את ה-JSON שהתקבל לכתובת שבסוד, ולא עושה שום פעולה אחרת.
import { createFileRoute } from "@tanstack/react-router";
import { mondayWebhook } from "@/lib/monday/webhook/route.server";

export const Route = createFileRoute("/api/public-routes/monday-webhook")({
  server: {
    handlers: {
      POST: ({ request }) => mondayWebhook(request),
    },
  },
});
