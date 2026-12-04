import { createFileRoute, redirect } from "@tanstack/react-router";

// הכניסה הראשית: שער ההתחברות מטפל במשתמש לא מחובר; מחובר מנותב לאזור שלו לפי תפקיד.
export const Route = createFileRoute("/_authed/")({
  beforeLoad: ({ context }) => {
    throw redirect({ to: context.user?.role === "admin" ? "/dashboard" : "/lecturer", replace: true });
  },
});