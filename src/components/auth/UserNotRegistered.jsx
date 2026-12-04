import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSecureLogout } from "@/lib/use-secure-logout";
import { AuthLayout } from "./AuthLayout";

// Signed in to Base44, but not a user of this app (invite-only apps).
export function UserNotRegistered() {
  const logout = useSecureLogout();
  return (
    <AuthLayout icon={UserX} title="אין גישה למערכת" subtitle="החשבון הזה לא הוזמן למערכת.">
      <p className="mb-6 text-center text-sm text-foreground">ההצטרפות בהזמנה בלבד. יש לפנות לניר לקבלת הזמנה, או להתחבר עם כתובת המייל שאליה נשלחה ההזמנה.</p>
      <Button variant="outline" className="h-12 w-full font-medium" onClick={logout}>
        התנתקות
      </Button>
    </AuthLayout>
  );
}