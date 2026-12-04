import { createFileRoute } from "@tanstack/react-router";
import LectureCalendarPage from "@/components/lecturer/calendar/LectureCalendarPage";

export const Route = createFileRoute("/_authed/lecturer/calendar/")({
  ssr: false,
  head: () => ({ meta: [{ title: "לוח הרצאות — RESTART" }] }),
  component: LectureCalendarPage,
});