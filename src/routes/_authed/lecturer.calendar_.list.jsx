import { createFileRoute } from "@tanstack/react-router";
import UpcomingListPage from "@/components/lecturer/calendar/UpcomingListPage";

export const Route = createFileRoute("/_authed/lecturer/calendar_/list")({
  ssr: false,
  head: () => ({ meta: [{ title: "הרצאות קרובות — RESTART" }] }),
  component: UpcomingListPage,
});