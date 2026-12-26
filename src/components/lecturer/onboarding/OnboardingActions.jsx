import { LogOut } from "lucide-react";
import { useSecureLogout } from "@/lib/use-secure-logout";

// שורת הכפתורים של שלב: במחשב זה לצד זה, בטאבלט ובנייד זה מתחת לזה. children = הכפתור הראשי של השלב.
export default function OnboardingActions({ children }) {
  const logout = useSecureLogout();
  return (
    <div className="mt-6 flex flex-col gap-3 lg:flex-row">
      <div className="flex-1 [&>*]:w-full">{children}</div>
      <button type="button" onClick={() => logout("/login")} className="btn-ghost w-full lg:flex-1">
        <LogOut className="h-4 w-4" /> התנתקות
      </button>
    </div>
  );
}
