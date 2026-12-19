import { CalendarClock, MapPin, Pencil, Users, Video, Wallet } from "lucide-react";
import { daysUntil } from "@/lib/next-action";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");
const price = (n) => `₪${Number(n).toLocaleString("he-IL")}`;

// זמן עד ההרצאה — מהמועד השמור בפנייה. מיום ההרצאה ואילך היא ממתינה לאישור ביצוע (אותו כלל שהשרת אוכף).
export const countdownOf = (date) => {
  if (!date) return "";
  const d = daysUntil(date);
  if (d < 0) return "ממתינה לאישור ביצוע";
  if (d === 0) return "היום";
  if (d === 1) return "מחר";
  return `בעוד ${d} ימים`;
};

// פרטי הביצוע של הרצאה מתוכננת. כל פרט פותח לעריכה את קבוצת פרטי ההזמנה שלו (onEdit) — בלי עותק נוסף של הנתונים.
export default function ExecutionSummary({ form, noCharge, volunteer, onEdit }) {
  const virtual = form.format === "virtual";
  const items = [
    { key: "date", group: "logistics", icon: CalendarClock, label: "מועד ההרצאה", value: [fmt(form.date), form.time].filter(Boolean).join(" · "), sub: countdownOf(form.date) },
    { key: "location", group: "logistics", icon: virtual ? Video : MapPin, label: "מיקום ואופן", value: virtual ? "הרצאה מקוונת" : form.location, sub: form.format === "physical" ? "הרצאה פיזית" : "" },
    { key: "participants", group: "audience", icon: Users, label: "משתתפים צפויים", value: String(form.participants ?? "").trim() },
    { key: "fee", group: "deal", icon: Wallet, label: "מחיר ללקוח", value: form.fee ? price(form.fee) : volunteer ? "בהתנדבות" : noCharge ? "ללא חיוב ללקוח" : "" },
  ];
  return (
    <ul className="grid gap-1 rounded-xl bg-card/70 p-1.5 sm:grid-cols-2">
      {items.map(({ key, group, icon: Icon, label, value, sub }) => (
        <li key={key}>
          <button
            type="button"
            onClick={() => onEdit?.(group)}
            title={`עריכת ${label}`}
            className="group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-right transition-colors hover:bg-card"
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-board-ops" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-muted-foreground">{label}</span>
              <span className={`line-clamp-2 text-[14px] font-semibold leading-snug ${value ? "text-foreground tabular-nums" : key === "fee" ? "text-amber-700" : "text-muted-foreground"}`}>
                {value || (key === "fee" ? "חסר מחיר · להשלמה" : "טרם נקבע")}
              </span>
              {sub && <span className="block text-[12px] font-semibold text-board-ops">{sub}</span>}
            </span>
            <Pencil className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}