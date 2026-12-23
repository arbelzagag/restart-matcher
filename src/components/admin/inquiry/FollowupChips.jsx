import { cn } from "@/lib/utils";
import { nowIL } from "@/lib/il-time";

const INPUT = "h-8 rounded-md border border-border bg-background/60 px-2 text-[13px] text-foreground focus:border-primary focus:outline-none focus-visible:outline-none";

// מועד בשעון ישראל: היום + n ימים, בשעה 09:00.
const inDays = (n) => {
  const d = new Date(`${nowIL().slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const QUICK = [
  { key: "none", label: "ללא" },
  { key: "1", label: "מחר", days: 1 },
  { key: "3", label: "עוד 3 ימים", days: 3 },
  { key: "7", label: "שבוע הבא", days: 7 },
  { key: "pick", label: "תאריך…" },
];

// מעקב בלחיצה אחת: ללא · מחר · עוד 3 ימים · שבוע הבא · תאריך ושעה לבחירה.
// value: { choice, date, time } → המועד בפועל מחושב ב־followupDate().
export const followupDate = (v) => {
  const q = QUICK.find((x) => x.key === v.choice);
  if (q?.days) return { date: inDays(q.days), time: "09:00" };
  if (v.choice === "pick" && v.date && v.time) return { date: v.date, time: v.time };
  return null;
};

export default function FollowupChips({ value, onChange, required = false }) {
  const options = required ? QUICK.filter((q) => q.key !== "none") : QUICK;
  return (
    <div>
      <div className="mb-1 text-[11.5px] font-medium text-muted-foreground">{required ? "מתי לחזור?" : "מעקב"}</div>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="מעקב">
        {options.map((o) => {
          const on = value.choice === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange({ ...value, choice: o.key })}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors",
                on ? "border-primary/40 bg-accent text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {value.choice === "pick" && (
        <div className="mt-1.5 flex gap-1.5">
          <input type="date" min={inDays(0)} value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} aria-label="תאריך המעקב" className={cn(INPUT, "flex-1")} dir="ltr" />
          <input type="time" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })} aria-label="שעת המעקב" className={INPUT} dir="ltr" />
        </div>
      )}
    </div>
  );
}
