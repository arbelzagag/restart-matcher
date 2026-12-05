import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { clearAppUserToken, clearPendingSocialLogin } from "@/lib/app-session";
import { setLiveData } from "@/lib/live-data";
import { clearLastPath } from "@/lib/last-page";

// יציאה מאובטחת — מנקה את כל מטמון React Query (נתוני משתמש והרשאות),
// את אסימון המשתמש ב-localStorage, סימון התחברות חיצונית פתוחה, את מאגרי הנתונים החיים בזיכרון,
// ואת זיכרון הנתיב האחרון — לפני יציאת Base44 והפניה ליעד (ברירת מחדל: מסך הכניסה).
// עוגיות אינן נמחקות כאן — הן בניהול פלטפורמת ההתחברות.
export function useSecureLogout() {
  const queryClient = useQueryClient();

  return (redirectUrl) => {
    queryClient.clear();
    clearAppUserToken();
    clearPendingSocialLogin();
    setLiveData({});
    clearLastPath();
    // יעד היציאה — רק בתוך האפליקציה.
    const target = new URL(typeof redirectUrl === "string" ? redirectUrl : "/login", window.location.origin);
    base44.auth.logout(target.origin === window.location.origin ? target.href : `${window.location.origin}/login`);
  };
}