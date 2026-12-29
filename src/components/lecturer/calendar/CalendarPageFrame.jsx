import { PageShell } from "@/components/PageShell";
import CalendarViewTabs from "@/components/lecturer/calendar/CalendarViewTabs";

// מסגרת משותפת לשתי התצוגות של לוח ההרצאות: כותרת, לשוניות ותוכן.
export default function CalendarPageFrame({ children }) {
  return (
    <PageShell title="לוח הרצאות">
      <CalendarViewTabs />
      {children}
    </PageShell>
  );
}