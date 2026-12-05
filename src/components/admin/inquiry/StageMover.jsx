import { stageByNum } from "@/lib/stages";
import { cn } from "@/lib/utils";

// העברת שלב ידנית — חזרה אחורה או קדימה. הפרטים, סימוני ה-V וההערות נשמרים כמו שהם.
export default function StageMover({ current, onMove, busy }) {
  return (
    <div className="border-t border-border/70 pt-5">
      <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">העברת שלב ידנית</div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type="button"
            disabled={n === current || !!busy}
            onClick={() => onMove(n)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors",
              n === current ? "border-primary/40 bg-accent text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground disabled:opacity-40"
            )}
          >
            {n}. {stageByNum(n).label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground/80">שינוי שלב לא מוחק פרטים, אישורים או הערות.</p>
    </div>
  );
}