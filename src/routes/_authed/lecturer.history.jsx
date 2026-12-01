import { createFileRoute } from "@tanstack/react-router";
import { LecturerHistoryPage } from "@/components/lecturer/LecturerHistoryPage";

export const Route = createFileRoute("/_authed/lecturer/history")({
  ssr: false,
  head: () => ({ meta: [{ title: "היסטוריית הרצאות — RESTART" }] }),
  component: LecturerHistoryPage,
});