import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { clearAppUserToken } from "@/lib/app-session";
import { setLiveData } from "@/lib/live-data";
import { clearLastPath } from "@/lib/last-page";

// יציאה מאובטחת — מנקה את כל מטמון React Query (נתוני משתמש והרשאות),
// את אסימון המשתמש ב-localStorage, את מאגרי הנתונים החיים בזיכרון,
// ואת זיכרון הנתיב האחרון — לפני יציאת Base44 והפניה למסך ההתחברות.
// עוגיות אינן נמחקות כאן — הן בניהול פלטפורמת ההתחברות.
export function useSecureLogout() {
  const { logout } = useAuth();
  const queryClient = useQueryClient();

  return (redirectUrl) => {
    queryClient.clear();
    clearAppUserToken();
    setLiveData({});
    clearLastPath();
    logout(redirectUrl);
  };
}