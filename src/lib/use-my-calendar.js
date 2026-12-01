import { useEffect, useState } from "react";
import { listMyCalendar } from "@/lib/view-fns";

// טוען את אירועי לוח ההרצאות של המרצה המחובר.
export function useMyCalendar(enabled = true) {
  const [events, setEvents] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    listMyCalendar().then((rows) => alive && setEvents(rows));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return events;
}