import { createFileRoute } from "@tanstack/react-router";
import LecturerOverview from "@/components/lecturer/overview/LecturerOverview";

export const Route = createFileRoute("/_authed/lecturer/")({
  ssr: false,
  head: () => ({ meta: [{ title: "ראשי — RESTART" }] }),
  component: LecturerOverview,
});