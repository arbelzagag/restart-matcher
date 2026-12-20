import { FileText } from "lucide-react";

// כפתור ״פרטים מלאים״ בכרטיסים שיש בהם כפתורי תשובה (ולכן הכרטיס עצמו לא לחיץ).
// אותו סגנון כמו ״הצג בלוח״ (ShowInCalendarButton), כדי ששני הכפתורים ייראו כזוג.
export default function LectureDetailsButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#b5e2e8] bg-[#f3fbfc] px-3 text-[13px] font-semibold text-[#00707a] transition-colors hover:bg-[#e0f4f7]"
    >
      <FileText className="h-3.5 w-3.5" aria-hidden />
      פרטים מלאים
    </button>
  );
}
