import { FORMATS, isIndividual } from "@/lib/inquiry";
import { cn } from "@/lib/utils";

const dmy = (d) => d.split("-").reverse().join("/");
const weekday = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", timeZone: "UTC" });

// פרטי ההרצאה והלקוח — כל פרט בנפרד. נושא ההרצאה בלבד, בלי הערכים שבחר הלקוח.
export default function AssignLectureDetails({ form }) {
  const virtual = form.format === "virtual";
  const items = [
    { label: "לקוח", value: (isIndividual(form) ? "" : form.orgName) || form.contactName, wide: true },
    { label: "נושא ההרצאה", value: form.topic, wide: true },
    { label: "תאריך", value: form.date && `${weekday(form.date)} · ${dmy(form.date)}`, nowrap: true },
    { label: "שעה", value: form.time, nowrap: true },
    { label: "אופן ההרצאה", value: FORMATS.find((f) => f.value === form.format)?.label },
    !virtual && { label: "מיקום", value: form.location, wide: true },
  ].filter(Boolean);

  return (
    <section className="rounded-xl border border-border px-3.5 py-3">
      <h3 className="mb-2 text-[13px] font-bold text-foreground">פרטי ההרצאה</h3>
      <dl className="grid grid-cols-3 gap-x-4 gap-y-2">
        {items.map((i) => (
          <div key={i.label} className={cn("min-w-0", i.wide && "col-span-3")}>
            <dt className="text-[12px] font-semibold text-muted-foreground">{i.label}</dt>
            <dd className={cn("text-[14px] font-semibold", i.value ? "text-foreground" : "text-muted-foreground", i.nowrap ? "whitespace-nowrap tabular-nums" : "break-words")}>
              <bdi>{i.value || "טרם נקבע"}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}