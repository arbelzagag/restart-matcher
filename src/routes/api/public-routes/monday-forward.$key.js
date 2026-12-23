// כתובת ציבורית ל-webhooks מבורדי test_sync ב-Monday.
// האימות: מפתח סודי בנתיב הכתובת (Monday לא שולח כותרות משלו).
// challenge מוחזר כמו שהוא; כל התראה אחרת מועברת כמו שהיא לכתובת שבסוד, בלי שום פעולה נוספת.
import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";

const encoder = new TextEncoder();

// השוואה בזמן קבוע, כדי שזמן התגובה לא יסגיר את המפתח.
function sameKey(given, expected) {
  const a = encoder.encode(given || "");
  const b = encoder.encode(expected || "");
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0 && b.length > 0;
}

export const Route = createFileRoute("/api/public-routes/monday-forward/$key")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!sameKey(params.key, secrets.get("MondayWebhookKey"))) {
          return Response.json({ error: "unauthorized" }, { status: 401 });
        }

        const raw = await request.text();
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return Response.json({ error: "invalid json" }, { status: 400 });
        }

        if (body && typeof body === "object" && "challenge" in body) {
          return Response.json({ challenge: body.challenge });
        }

        const target = secrets.get("MondayWebhookForwardUrl");
        if (!target) return Response.json({ error: "forward url not set" }, { status: 500 });

        const res = await fetch(target, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: raw,
        }).catch(() => null);

        if (!res || !res.ok) return Response.json({ error: "forward failed" }, { status: 502 });
        return Response.json({ ok: true });
      },
    },
  },
});