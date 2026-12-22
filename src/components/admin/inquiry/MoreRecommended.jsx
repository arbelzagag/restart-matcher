import { Send, Sparkles } from "lucide-react";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark, SystemMark } from "./LecturerMarks";

// ממתינה לתשובות מרצים: מרצים מומלצים שעוד לא קיבלו בקשה, ישר מתחת לבקשות שנשלחו.
// לחיצה על מרצה מסמנת אותו ועוברת לבחירת המרצים, שם שולחים מאותו פס שליחה.
export default function MoreRecommended({ featured, onPick, onAll }) {
  return (
    <div className="rounded-xl border border-primary/20 bg-primary/[0.03] px-3.5 py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[14px] font-bold text-foreground">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          רוצים לשלוח למרצים נוספים?
        </p>
        <button type="button" onClick={onAll} className="btn-secondary h-8 px-3 text-[12.5px]">
          <Send className="h-3.5 w-3.5" /> בחירה מכל המאגר
        </button>
      </div>
      {featured.length ? (
        <>
          <p className="mb-2 text-[12.5px] text-muted-foreground">המערכת ממליצה על המרצים האלה, שעוד לא קיבלו בקשה. לחיצה מסמנת את המרצה לשליחה.</p>
          <ul className="flex flex-wrap gap-2">
            {featured.map(({ lecturer, source }) => (
              <li key={lecturer.id}>
                <button
                  type="button"
                  onClick={() => onPick(lecturer.id)}
                  className="flex items-center gap-2 rounded-xl border border-border bg-card py-1.5 pe-3 ps-1.5 text-start transition-colors hover:border-primary/50 hover:bg-primary/[0.05]"
                >
                  <LecturerThumb lecturer={lecturer} />
                  <span className="space-y-0.5">
                    <span className="block text-[13.5px] font-bold text-foreground">{lecturer.name}</span>
                    {source === "customer" ? <PreferredMark /> : <SystemMark />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[12.5px] text-muted-foreground">אין כרגע המלצות נוספות. אפשר לבחור מכל מאגר המרצים.</p>
      )}
    </div>
  );
}
