import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminMonthAssignments } from "@/lib/month-fns";
import { monthOf } from "@/lib/board-overview";
import BoardOpening from "./BoardOpening";

// ראש הלוח — נספר מכל הפניות בלוח, בלי קשר לסינון.
export default function BoardOverview({ opps, lecturerOf, tiles }) {
  return <BoardOpening opps={opps} lecturerOf={lecturerOf} month={useMonthItems(opps)} tiles={tiles} />;
}

function useMonthItems(opps) {
  const load = useServerFn(adminMonthAssignments);
  // נטען מחדש כשמספר השיבוצים בלוח משתנה.
  const stamp = opps.filter((o) => o.lecturer).length;
  const { data } = useQuery({ queryKey: ["board-month-assignments", stamp], queryFn: () => load(), placeholderData: (prev) => prev });
  const m = monthOf(opps, Array.isArray(data) ? data : null);
  return [
    { label: "פניות חדשות", value: m.created },
    { label: "שיבוצים", value: m.assigned },
    { label: "הרצאות", value: m.lectures, note: m.held ? `${m.held} התקיימו` : "" },
  ];
}
