import { AlertCircle } from "lucide-react";

// הפרטים שנדרשים לפני הפעולה — כל פרט לחיץ: פותח את הקבוצה שלו ומעביר אליו את המיקוד.
export default function MissingFieldsHint({ prefix, fields, onPick }) {
  return (
    <>
      {prefix}:{" "}
      {fields.map((f, i) => (
        <span key={f.key}>
          {i > 0 && ", "}
          <button
            type="button"
            onClick={() => onPick(f.key)}
            className="font-bold underline decoration-dotted underline-offset-2 transition-colors hover:decoration-solid"
          >
            {f.label}
          </button>
        </span>
      ))}
    </>
  );
}
// אותה רשימה כהתראה אדומה בראש העמוד — כדי שלא תתפספס בסרגל שבתחתית.
export function MissingFieldsBanner({ children }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/[0.06] px-3.5 py-2.5 text-[13px] font-semibold leading-relaxed text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}
