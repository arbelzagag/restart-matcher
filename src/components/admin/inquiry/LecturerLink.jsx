import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

// קישור לכרטיס המרצה — על השם ועל התמונה ברשימות המרצים.
// newTab — נפתח בכרטיסייה חדשה (מתוך בחירת מרצים, כדי לא לאבד את הבחירה שסומנה).
// הלחיצה לא מגיעה לשורה שמסביב (שבבחירת מרצים מסמנת או מבטלת בחירה).
export default function LecturerLink({ lecturerId, newTab = false, title, className, children }) {
  if (!lecturerId) return children;
  return (
    <Link
      to="/lecturers/$lecturerId"
      params={{ lecturerId }}
      title={title}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      {...(newTab ? { target: "_blank", rel: "noopener" } : {})}
      className={cn("rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", className)}
    >
      {children}
    </Link>
  );
}
