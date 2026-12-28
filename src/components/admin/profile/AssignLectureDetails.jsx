import { Pencil } from "lucide-react";
import { FORMATS, isIndividual } from "@/lib/inquiry";
import { dayDate } from "@/lib/lecture-countdown";

// מה שכבר ידוע, בקצרה: לקוח ונושא, מועד ומקום, והמחיר אם כבר נקבע (עם אפשרות לשנות).
// נושא ההרצאה בלבד, בלי הערכים שבחר הלקוח.
export default function AssignLectureDetails({ form, price, onEditPrice }) {
  const virtual = form.format === "virtual";
  const client = (isIndividual(form) ? "" : form.orgName) || form.contactName;
  const when = form.date ? [dayDate(form.date), form.time].filter(Boolean).join(" · ") : "מועד טרם נקבע";
  const where = virtual ? FORMATS.find((f) => f.value === "virtual")?.label || "וירטואלי" : form.location || "מיקום טרם נקבע";
  return (
    <section aria-label="פרטי ההרצאה" className="space-y-0.5 rounded-xl bg-muted/50 px-3.5 py-2.5 text-[14px]">
      <p className="font-bold text-foreground"><bdi>{[client, form.topic].filter(Boolean).join(" · ") || "פרטי ההרצאה"}</bdi></p>
      <p className="text-muted-foreground"><bdi className="tabular-nums">{when}</bdi> · <bdi>{where}</bdi></p>
      {price && (
        <p className="flex items-center gap-1 text-muted-foreground">
          המחיר ללקוח: <bdi className="font-semibold tabular-nums text-foreground">{price}</bdi>
          {onEditPrice && (
            <button type="button" onClick={onEditPrice} aria-label="שינוי המחיר" title="שינוי המחיר" className="grid h-7 w-7 place-items-center rounded-full hover:bg-card hover:text-primary">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </p>
      )}
    </section>
  );
}
