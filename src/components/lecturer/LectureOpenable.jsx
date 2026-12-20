import { cn } from "@/lib/utils";

// עוטף כרטיס הרצאה בלי כפתורים פנימיים, כך שלחיצה עליו (או Enter / רווח במקלדת) פותחת את חלון ״פרטי ההרצאה״.
// בלי onOpen (למשל מחוץ לאזור המרצה) — div רגיל, בדיוק כמו קודם.
// div עם role="button" ולא <button>, כי בתוך הכרטיס יש כותרות ורשימות שאסור לשים בתוך כפתור.
export default function LectureOpenable({ onOpen, className, children }) {
  if (!onOpen) return <div className={className}>{children}</div>;
  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-haspopup="dialog"
      onClick={onOpen}
      onKeyDown={onKeyDown}
      className={cn(
        className,
        "cursor-pointer transition-[box-shadow,border-color,background-color] hover:shadow-[0_4px_14px_rgba(37,56,61,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]"
      )}
    >
      {children}
    </div>
  );
}
