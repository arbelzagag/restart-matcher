import { Tags } from "lucide-react";

// הערכים של המרצה — כתגיות ברורות, באותה שפה כמו בעמוד המרצה אצל הצוות.
export function MyValues({ values = [], children }) {
  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <Tags className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">הערכים שלי</h3>
        {children}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {values.length === 0 ? (
          <span className="text-sm text-muted-foreground">עוד לא הוגדרו ערכים</span>
        ) : (
          values.map((v) => (
            <span key={v} className="rounded-md border border-primary/25 bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-foreground">
              {v}
            </span>
          ))
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">לפי הערכים האלה ניר מתאים לך הרצאות</p>
    </div>
  );
}

export default MyValues;
