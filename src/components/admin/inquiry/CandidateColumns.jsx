import { cn } from "@/lib/utils";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { PICK_GRID, PICK_LIST } from "./pick-grid";

const CELL = "md:border-s md:border-transparent md:ps-4";

// שורת כותרות אחת למועמדים המרכזיים ולשאר המאגר — הכרטיסים עצמם בלי תוויות חוזרות.
// תקופת המדידה מוצגת פעם אחת, זו שמשמשת בפועל את חישוב ההרצאות שהתקיימו.
export default function CandidateColumns() {
  return (
    <div className={cn(PICK_LIST, "hidden md:block")} aria-hidden="true">
      <div className={cn("grid items-end gap-x-4 border border-transparent px-3.5 text-[12px] font-semibold text-muted-foreground", PICK_GRID)}>
        <span>מרצה</span>
        <span className={CELL}>התאמת ערכים</span>
        <span className={cn(CELL, "flex flex-col leading-tight")}>
          הרצאות שהתקיימו
          <span className="text-[11px] font-medium text-muted-foreground/80">{MEASUREMENT_MONTHS} החודשים האחרונים</span>
        </span>
      </div>
    </div>
  );
}