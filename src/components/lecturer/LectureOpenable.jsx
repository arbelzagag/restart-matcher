import { cn } from "@/lib/utils";

// עוטף כרטיס הרצאה כך שלחיצה עליו פותחת את חלון ״פרטי ההרצאה״. בלי onOpen (למשל מחוץ לאזור המרצה) — בדיוק כמו קודם.
//
// לחיצה לא פותחת את החלון כשהיא על:
//   • כפתור, קישור או שדה בתוך הכרטיס (״אני זמין״, ״הצג בלוח״, טופס מועד חלופי...) — הם עובדים כרגיל;
//   • אזור שסומן data-no-open (למשל כל שורת כפתורי התשובה — כדי שגם לחיצה ברווח בין הכפתורים לא תפתח);
//   • סימון טקסט (למשל העתקת כתובת).
//
// hasActions — כרטיס שיש בו כפתורים: הכרטיס עצמו לא מסומן ככפתור (אסור כפתור בתוך כפתור),
// ובמקלדת פותחים דרך שם הלקוח בכותרת (LectureCardHead עם onOpen). בלי hasActions — כל הכרטיס כפתור, כולל Enter / רווח.
const INTERACTIVE = "button, a, input, textarea, select, label, [role=button], [data-no-open]";

export default function LectureOpenable({ onOpen, hasActions = false, as: Tag = "div", className, children }) {
  if (!onOpen) return <Tag className={className}>{children}</Tag>;

  const onClick = (e) => {
    const inner = e.target.closest?.(INTERACTIVE);
    if (inner && inner !== e.currentTarget && e.currentTarget.contains(inner)) return;
    if (window.getSelection?.()?.toString()) return;
    onOpen();
  };
  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };
  const a11y = hasActions ? {} : { role: "button", tabIndex: 0, "aria-haspopup": "dialog", onKeyDown };

  return (
    <Tag
      {...a11y}
      onClick={onClick}
      className={cn(
        className,
        "cursor-pointer transition-[box-shadow,border-color,background-color] hover:shadow-[0_4px_14px_rgba(37,56,61,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]"
      )}
    >
      {children}
    </Tag>
  );
}
