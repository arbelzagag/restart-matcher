import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

// קישור לכרטיס המרצה — על שם המרצה (ועל התמונה) בכל מקום לאורך הפייפליין: לוח, פנייה, לקוח.
// העמוד הנוכחי עובר לכרטיס (from), כדי ש״חזרה״ שם תחזיר לכאן ולא למאגר המרצים.
// הלחיצה לא מגיעה לאלמנט שמסביב (כרטיס בלוח שפותח פנייה, שורה שמסמנת בחירה).
export default function LecturerLink({ lecturerId, title, className, children }) {
  const { pathname } = useLocation();
  if (!lecturerId) return children;
  return (
    <Link
      to="/lecturers/$lecturerId"
      params={{ lecturerId }}
      search={pathname && !pathname.startsWith("/lecturers") ? { from: pathname } : {}}
      title={title}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn("rounded-sm underline-offset-4 hover:text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", className)}
    >
      {children}
    </Link>
  );
}
