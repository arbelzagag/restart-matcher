import { Link, useParams } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

// קישור לכרטיס המרצה — על השם ועל התמונה ברשימות המרצים.
// newTab — נפתח בכרטיסייה חדשה (לא בשימוש ברשימות הפנייה: בתצוגה המקדימה של Base44 כרטיסייה חדשה מאבדת את החיבור).
// הלחיצה לא מגיעה לשורה שמסביב (שבבחירת מרצים מסמנת או מבטלת בחירה).
// בתוך פנייה — מזהה הפנייה עובר לכרטיס (from), כדי ש״חזרה״ שם תחזיר לפנייה ולא למאגר.
export default function LecturerLink({ lecturerId, newTab = false, title, className, children }) {
  const { id: inquiryId } = useParams({ strict: false });
  if (!lecturerId) return children;
  return (
    <Link
      to="/lecturers/$lecturerId"
      params={{ lecturerId }}
      search={inquiryId ? { from: String(inquiryId) } : {}}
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
