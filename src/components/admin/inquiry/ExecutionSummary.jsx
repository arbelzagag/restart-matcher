import { CalendarClock, MapPin, Users, Wallet } from "lucide-react";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// סיכום ביצוע לקראת ההרצאה ואחריה — המועד, המקום, הקהל והמחיר, בלי רשימות המלצות.
export default function ExecutionSummary({ form }) {
  const items = [
    { icon: CalendarClock, label: "מועד", value: [fmt(form.date), form.time].filter(Boolean).join(" · ") },
    { icon: MapPin, label: "מיקום ואופן", value: form.format === "virtual" ? "וירטואלי" : form.location },
    { icon: Users, label: "משתתפים", value: form.participants },
    { icon: Wallet, label: "מחיר ללקוח", value: form.fee ? `₪${form.fee}` : "" },
  ];
  return (
    <section className="rounded-2xl border border-board-ops/25 bg-board-ops-soft/50 p-4">
      <h2 className="flex items-center gap-2 text-[16px] font-bold text-board-ops">
        <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-board-ops" />
        פרטי הביצוע
      </h2>
      <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {items.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-2.5">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-board-ops/80" />
            <div className="min-w-0">
              <dt className="text-[12px] text-muted-foreground">{label}</dt>
              <dd className="truncate text-[14px] font-semibold text-foreground">{value || "לא צוין"}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}