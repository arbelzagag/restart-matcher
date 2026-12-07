import { cn } from "@/lib/utils";

// העדפות המרצים של הלקוח — תצוגה בלבד; בחירת מרצים מתבצעת באזור בקשות הזמינות.
export default function PreferredLecturers({ preferred = [], invited = [], nameOf }) {
  const sent = new Set(
    invited.filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").map((r) => r.lecturerId)
  );
  if (!preferred.length) return <p className="text-[13px] text-muted-foreground">הלקוח לא ציין מרצים מועדפים</p>;
  return (
    <ul className="space-y-1.5">
      {preferred.map((id) => (
        <li key={id} className="flex items-center justify-between gap-2 text-[13px]">
          <span className="truncate font-semibold text-foreground">{nameOf(id)}</span>
          <span className={cn("shrink-0 text-[11px] font-bold", sent.has(id) ? "text-primary" : "text-muted-foreground")}>
            {sent.has(id) ? "נשלחה בקשה" : "טרם נשלחה"}
          </span>
        </li>
      ))}
    </ul>
  );
}