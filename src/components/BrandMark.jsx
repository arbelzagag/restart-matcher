import { cn } from "@/lib/utils";
import RestoryWordmark from "./RestoryWordmark";

// מיתוג המוצר על רקע לבן: RESTORY בולט, ״מרכז המרצים״ ככותרת משנית ו״מבית RESTART״ בשורה עדינה.
// size="sm" — לפס העליון במובייל ולתפריט הנפתח.
export default function BrandMark({ size = "lg" }) {
  const lg = size === "lg";
  return (
    <div className="flex min-w-0 flex-col items-start">
      <RestoryWordmark className={lg ? "text-[30px]" : "text-[21px]"} />
      <span className={cn("font-semibold text-foreground/80", lg ? "mt-1.5 text-[14px] leading-tight" : "mt-0.5 text-[12px] leading-tight")}>
        מרכז המרצים
        {!lg && <span className="font-normal text-muted-foreground"> · מבית RESTART</span>}
      </span>
      {lg && <span className="mt-0.5 text-[11.5px] leading-tight text-muted-foreground">מבית RESTART</span>}
    </div>
  );
}