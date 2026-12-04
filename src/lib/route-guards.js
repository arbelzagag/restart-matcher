import { redirect } from "@tanstack/react-router";

// בדיקת תפקיד משותפת למסכי הניהול: רק admin נכנס. כל משתמש אחר מופנה לאזור המרצה,
// ושם מרצה מקושר רואה את האזור שלו ומשתמש ללא שיוך רואה את מסך ההמתנה.
export function requireAdminRoute({ context }) {
  if (context.user?.role !== "admin") throw redirect({ to: "/lecturer", replace: true });
}