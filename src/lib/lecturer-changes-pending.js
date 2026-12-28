// מרצים עם שינוי בפרופיל שעוד לא נצפה — משותף לתפריט הצד (מונה ליד "מאגר מרצים") ולמאגר המרצים (סדר ותווית).
// מתעדכן בזמן אמת (subscribe לטבלת LecturerChange — הקריאה בה מותרת למנהל בלבד) ומיד אחרי שמנהל צפה בשינויים.
// אין שינויים פתוחים → קבוצה ריקה → אין badge בכלל.
import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { adminChangedLecturers } from "@/lib/lecturer-change-fns";

const EVENT = "restart:lecturer-changes-seen";

// לקרוא אחרי שמנהל צפה בשינויים, כדי שהמונה והמאגר יתעדכנו מיד.
export const notifyLecturerChangesSeen = () => window.dispatchEvent(new Event(EVENT));

// enabled=false — לא פונה לשרת בכלל (למשל בתפריט של מרצה).
export function useChangedLecturers(enabled = true) {
  const [ids, setIds] = useState(() => new Set());
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    let timer = null;
    const load = () => adminChangedLecturers().then((rows) => alive && setIds(new Set(rows || []))).catch(() => {});
    // כמה עדכונים ברצף (למשל שמירה שמעדכנת את הרשומה פעמיים) — טעינה אחת.
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 400);
    };
    load();
    window.addEventListener(EVENT, load);
    let unsubscribe = null;
    try {
      unsubscribe = base44.entities.LecturerChange.subscribe(reload);
    } catch {
      // אין זמן-אמת — המונה מתעדכן בטעינה הבאה של המסך
    }
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener(EVENT, load);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [enabled]);
  return ids;
}
