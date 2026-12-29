// ── ריצה מתוזמנת של הסנכרון עם Monday. ה-Workflow "Every 5 Minutes" של Base44 קורא לכתובת הזו. ──
// תחת /api/public-routes/ כי רק שם התצוגה המקדימה מקבלת קריאות בלי התחברות. ההגנות: ב-sync/tick-route.server.
import { createFileRoute } from "@tanstack/react-router";
import { mondaySyncTick } from "@/lib/monday/sync/tick-route.server";

export const Route = createFileRoute("/api/public-routes/monday-sync-tick")({
  server: {
    handlers: {
      POST: ({ request, context }) => mondaySyncTick(request, context),
    },
  },
});
