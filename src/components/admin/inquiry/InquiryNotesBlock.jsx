const AREA =
  "w-full resize-y rounded-lg border border-border bg-background/60 px-2.5 py-2 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none";

// בקשות והערות מהלקוח — חלק מפרטי ההרצאה. בתצוגה: הטקסט, או שורה קצרה כשאין; בעריכת הקבוצה: שדה טקסט.
export default function InquiryNotesBlock({ clientNotes, set, readOnly }) {
  const text = String(clientNotes || "").trim();
  return (
    <div>
      <div className="mb-1 text-[12px] font-semibold text-muted-foreground">בקשות והערות מהלקוח</div>
      {!readOnly ? (
        <textarea
          rows={2}
          value={clientNotes}
          onChange={(e) => set("clientNotes", e.target.value)}
          placeholder="בקשות או הערות שהגיעו מהלקוח"
          aria-label="בקשות והערות מהלקוח"
          className={AREA}
        />
      ) : text ? (
        <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-foreground">{text}</p>
      ) : (
        <p className="text-[13px] text-muted-foreground">אין הערות נוספות</p>
      )}
    </div>
  );
}