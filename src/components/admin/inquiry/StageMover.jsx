import { ArrowLeft, ArrowRight } from "lucide-react";
import { stageByNum } from "@/lib/stages";

const MAX = 3; // מעבר ידני עד ״ממתינה לתשובות מרצים״; משם ההתקדמות לפי תשובות ושיבוץ.

// מעבר שלב ידני — הקודם תמיד זמין, הבא בודק שהפרטים אושרו לפני המעבר.
export default function StageMover({ current, onMove, busy }) {
  const prev = current > 1 ? Math.min(current - 1, MAX) : null;
  const next = current < MAX ? current + 1 : null;
  const btn = "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-[12px] font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:opacity-40";
  return (
    <div className="border-t border-border/70 pt-5">
      <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">מעבר בין שלבים</div>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={!prev || !!busy} onClick={() => onMove(prev)} className={btn}>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{prev ? `הקודם: ${stageByNum(prev).label}` : "הקודם"}</span>
        </button>
        <button type="button" disabled={!next || !!busy} onClick={() => onMove(next)} className={btn}>
          <span className="truncate">{next ? `הבא: ${stageByNum(next).label}` : "הבא"}</span>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground/80">אפשר גם ללחוץ על שלב בסרגל למעלה. שינוי שלב לא מוחק פרטים, אישורים או הערות.</p>
    </div>
  );
}