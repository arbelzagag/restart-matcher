import { createFileRoute, redirect } from "@tanstack/react-router";
import { readLastLecturerPath } from "@/lib/last-page";

// הכניסה הראשית: שער ההתחברות מטפל במשתמש לא מחובר; מחובר מנותב לאזור שלו לפי תפקיד.
// מרצה שרענן ונחת על "/" חוזר לעמוד המרצה האחרון שלו (למשל הפרופיל) במקום להתקדם ל-/lecturer/requests.
export const Route = createFileRoute("/_authed/")({
  beforeLoad: ({ context }) => {
    if (context.user?.role === "admin") throw redirect({ to: "/dashboard", replace: true });
    const last = readLastLecturerPath();
    throw redirect({ to: last || "/lecturer/requests", replace: true });
  },
});