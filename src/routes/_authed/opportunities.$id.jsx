import { createFileRoute, redirect } from "@tanstack/react-router";

// כל שלבי הפנייה מנוהלים בעמוד הפנייה האחיד — קישורים ישנים מועברים אליו.
export const Route = createFileRoute("/_authed/opportunities/$id")({
  ssr: false,
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/inquiries/$id", params: { id: params.id }, replace: true });
  },
});