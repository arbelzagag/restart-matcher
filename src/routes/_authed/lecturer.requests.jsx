import { createFileRoute } from "@tanstack/react-router";
import { LecturerHome } from "@/components/lecturer/LecturerHome";

export const Route = createFileRoute("/_authed/lecturer/requests")({
  ssr: false,
  validateSearch: (search) => (typeof search.request === "string" && search.request ? { request: search.request.slice(0, 64) } : {}),
  head: () => ({ meta: [{ title: "פניות אליי — RESTART" }] }),
  component: RequestsPage,
});

function RequestsPage() {
  const { request } = Route.useSearch();
  return <LecturerHome focusId={request} />;
}