import { createFileRoute, Outlet } from "@tanstack/react-router";
import CalendarPageFrame from "@/components/lecturer/calendar/CalendarPageFrame";

// מסגרת לוח ההרצאות — הכותרת והלשוניות נשארות במקום, והתצוגה מתחלפת לפי הכתובת.
export const Route = createFileRoute("/_authed/lecturer/calendar")({
  ssr: false,
  component: () => (
    <CalendarPageFrame>
      <Outlet />
    </CalendarPageFrame>
  ),
});