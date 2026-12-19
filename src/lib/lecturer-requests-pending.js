// מרצים עם הצעה ממתינה לאישור — משותף לתפריט הצד (מונה) ולמאגר המרצים (סדר ותווית).
import { useEffect, useState } from "react";
import { adminPendingLecturerRequests } from "@/lib/lecturer-request-fns";

const EVENT = "restart:lecturer-requests-change";

// לקרוא אחרי אישור/דחייה כדי שהמונה והמאגר יתעדכנו מיד.
export const notifyLecturerRequestsChanged = () => window.dispatchEvent(new Event(EVENT));

// enabled=false — לא פונה לשרת בכלל (למשל בתפריט של מרצה).
export function usePendingLecturerRequests(enabled = true) {
  const [ids, setIds] = useState(() => new Set());
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const load = () => adminPendingLecturerRequests().then((rows) => alive && setIds(new Set(rows || []))).catch(() => {});
    load();
    window.addEventListener(EVENT, load);
    return () => { alive = false; window.removeEventListener(EVENT, load); };
  }, [enabled]);
  return ids;
}
