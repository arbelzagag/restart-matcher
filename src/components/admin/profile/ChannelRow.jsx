import { useState } from "react";

// שורה קצרה בחלון «השיבוץ הושלם»: מה נשלח ולמי, ״צפייה״ שקטה וכפתור שליחה אחד.
// הנוסח נפתח מתחת לשורה רק בלחיצה, והעריכה — מתוך הצפייה.
// preview / edit — תוכן הנפתח; action — כפתור השליחה (או null); status — תג במקום הכפתורים (למשל ״נשלחה״).
export default function ChannelRow({ title, detail, status, preview, edit, action }) {
  const [open, setOpen] = useState(null);
  const link = "rounded-md px-2 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-primary";
  return (
    <div className="border-t border-border py-2.5">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold text-foreground">{title}</div>
          {detail && <div className="truncate text-[13px] text-muted-foreground">{detail}</div>}
        </div>
        {status || (
          <div className="flex shrink-0 items-center gap-1">
            {preview && (
              <button type="button" onClick={() => setOpen(open ? null : "preview")} aria-expanded={!!open} className={link}>
                {open ? "סגירה" : "צפייה"}<span className="sr-only"> · {title}</span>
              </button>
            )}
            {action}
          </div>
        )}
      </div>
      {!status && open && (
        <div className="mt-2 rounded-xl bg-muted/50 p-3 text-[13.5px] leading-relaxed">
          {open === "edit" ? <div className="space-y-2">{edit}</div> : preview}
          {edit && (
            <button type="button" onClick={() => setOpen(open === "edit" ? "preview" : "edit")} className="mt-2 text-[13px] font-semibold text-primary hover:underline">
              {open === "edit" ? "חזרה לתצוגה" : "עריכת הנוסח"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const SendButton = ({ children, ...p }) => (
  <button type="button" {...p} className="btn-ghost h-9 px-3.5 text-[13.5px] disabled:opacity-40">{children}</button>
);
