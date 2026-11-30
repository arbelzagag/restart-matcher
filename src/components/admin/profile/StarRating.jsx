import { Star } from "lucide-react";

// בחירת דירוג לקוח: 1 עד 5 כוכבים שלמים, בלי חצאים.
export default function StarRating({ value, onChange }) {
  return (
    <div className="flex items-center gap-1" dir="rtl" role="radiogroup" aria-label="דירוג הלקוח">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          onClick={() => onChange(n)}
          aria-label={`${n} כוכבים`}
          className="rounded p-0.5 transition-transform hover:scale-110"
        >
          <Star className={`h-7 w-7 ${n <= (value || 0) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
        </button>
      ))}
    </div>
  );
}