import { FORMATS, isIndividual } from "@/lib/inquiry";

const dmy = (d) => d.split("-").reverse().join("/");
const weekday = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", timeZone: "UTC" });

// פרטי ההרצאה בשתי שורות קצרות: לקוח ונושא, ואז מועד ומקום. נושא ההרצאה בלבד, בלי הערכים שבחר הלקוח.
export default function AssignLectureDetails({ form }) {
  const virtual = form.format === "virtual";
  const client = (isIndividual(form) ? "" : form.orgName) || form.contactName;
  const when = form.date ? `${weekday(form.date)} · ${dmy(form.date)}${form.time ? ` · ${form.time}` : ""}` : "מועד טרם נקבע";
  const where = virtual ? FORMATS.find((f) => f.value === "virtual")?.label || "וירטואלי" : form.location || "מיקום טרם נקבע";
  return (
    <section aria-label="פרטי ההרצאה" className="space-y-0.5 border-t border-border pt-3 text-[14px]">
      <p className="font-semibold text-foreground"><bdi>{[client, form.topic].filter(Boolean).join(" · ") || "פרטי ההרצאה"}</bdi></p>
      <p className="text-muted-foreground"><bdi className="tabular-nums">{when}</bdi> · <bdi>{where}</bdi></p>
    </section>
  );
}
