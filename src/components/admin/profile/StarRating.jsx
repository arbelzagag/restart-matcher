import { Star } from "lucide-react";

// בחירת דירוג 1–5 כוכבים.
export default function StarRating({ value, onChange }) {
  return (
    <div className="flex items-center gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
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