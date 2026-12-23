// ── כתובת ציבורית ל-webhook מ-Monday. ──
// מוגנת במפתח בכתובת (?token=...). מעבירה את ה-JSON שהתקבל לכתובת שבסוד, ולא עושה שום פעולה אחרת.
import { createFileRoute } from "@tanstack/react-router";
import { mondayWebhook } from "@/lib/monday/webhook/route.server";

export const Route = createFileRoute("/api/monday/webhook")({
  server: {
    handlers: {
      POST: ({ request }) => mondayWebhook(request),
    },
  },
});
