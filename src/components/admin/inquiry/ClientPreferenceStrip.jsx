import { Star } from "lucide-react";
import PreferredLecturers from "./PreferredLecturers";

// העדפת הלקוח למרצים — תצוגה בלבד, בשורה אחת בראש מרכז המרצים.
export default function ClientPreferenceStrip({ preferred, live, nameOf, allowAlternatives, opportunity, isRemoved }) {
  if (!preferred.length && allowAlternatives !== false) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-board-pref/20 bg-board-pref-soft px-2.5 py-1.5">
      <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-board-pref">
        <Star className="h-3 w-3" aria-hidden="true" /> העדפת הלקוח
      </span>
      {preferred.length > 0 ? (
        <PreferredLecturers preferred={preferred} invited={live} nameOf={nameOf} opportunity={opportunity} isRemoved={isRemoved} />
      ) : (
        <span className="text-[12px] text-muted-foreground">לא צוינו מרצים מועדפים</span>
      )}
      {allowAlternatives === false && (
        <span className="text-[11.5px] font-semibold text-board-pref/80">· הלקוח ביקש מרצה זה בלבד</span>
      )}
    </div>
  );
}