import { createFileRoute } from "@tanstack/react-router";
import { LecturerHome } from "@/components/lecturer/LecturerHome";

export const Route = createFileRoute("/_authed/lecturer/requests")({
  ssr: false,
  head: () => ({ meta: [{ title: "פניות אליי — RESTART" }] }),
  component: LecturerHome,
});