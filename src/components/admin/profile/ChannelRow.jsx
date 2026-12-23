import { useState } from "react";

// שורה אחת בחלון «השיבוץ הושלם»: מי מקבל ובאיזו דרך, ושלוש לחיצות קטנות — תצוגה, עריכה, שליחה.
// התצוגה והעריכה נפתחות מתחת לשורה רק בלחיצה, כדי שהחלון יישאר נקי.
// preview / edit — תוכן הנפתח; action — כפתור השליחה (או null); status — תג במקום הכפתורים (למשל ״נשלחה״).
export default function ChannelRow({ title, detail, status, preview, edit, action }) {
  const [open, setOpen] = useState(null);
  const toggle = (k) => setOpen((cur) => (cur === k ? null : k));
  const tab = (k, label) => (
    <button type="button" onClick={() => toggle(k)} aria-pressed={open === k}
      className={`rounded-md px-2 py-1 text-[13px] font-medium hover:bg-muted ${open === k ? "bg-muted text-foreground" : "text-muted-foreground"}`}>
      {label}
    </button>
  );
  return (
    <div className="border-t border-border py-2.5">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-medium text-foreground">{title}</div>
          {detail && <div className="truncate text-[12px] text-muted-foreground">{detail}</div>}
        </div>
        {status ? status : (
          <div className="flex shrink-0 items-center gap-0.5">
            {preview && tab("preview", "תצוגה")}
            {edit && tab("edit", "עריכה")}
            {action}
          </div>
        )}
      </div>
      {open === "preview" && preview && <div className="mt-2 rounded-lg bg-muted/50 p-3 text-[13px] leading-relaxed">{preview}</div>}
      {open === "edit" && edit && <div className="mt-2 space-y-2">{edit}</div>}
    </div>
  );
}

export const SendButton = ({ children, ...p }) => (
  <button type="button" {...p} className="rounded-md bg-foreground px-2.5 py-1 text-[13px] font-medium text-background hover:opacity-90 disabled:opacity-40">{children}</button>
);
