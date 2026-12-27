// ── כתובת ציבורית ל-webhook מ-Monday. ──
// תחת /api/public-routes/ כי רק שם התצוגה המקדימה של Base44 מקבלת קריאות מבחוץ (בלי התחברות).
// מוגנת במפתח בכתובת (?key=, כי Monday לא שולח כותרות). שלב 1: שומרת את ההתראה ביומן, ולא עושה שום פעולה על סמך ההתראה.
import { createFileRoute } from "@tanstack/react-router";
import { mondayWebhook } from "@/lib/monday/webhook/route.server";

export const Route = createFileRoute("/api/public-routes/monday-webhook")({
  server: {
    handlers: {
      POST: ({ request, context }) => mondayWebhook(request, context),
    },
  },
});
