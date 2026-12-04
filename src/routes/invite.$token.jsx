import { createFileRoute, redirect } from "@tanstack/react-router";

// קישור בקשת זמינות: מוביל לבקשה המסוימת באזור האישי. אם צריך התחברות — שער הכניסה מחזיר לאותה בקשה.
export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/lecturer/requests", search: { request: String(params.token).slice(0, 64) } });
  },
});