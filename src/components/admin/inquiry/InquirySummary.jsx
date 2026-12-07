import { AlertCircle } from "lucide-react";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-[3px]">
      <dt className="shrink-0 text-[12px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-[14px] font-semibold text-foreground">{children || "—"}</dd>
    </div>
  );
}

// תקציר הפנייה — תמיד גלוי, גם כשכל הקבוצות מכווצות.
export default function InquirySummary({ form, attention = 0 }) {
  const when = [fmt(form.date), form.time].filter(Boolean).join(" · ");
  const place = form.format === "virtual" ? "וירטואלי" : form.location;
  return (
    <div>
      <dl>
        <Row label="איש קשר">{form.contactName}</Row>
        <Row label="טלפון">{form.phone ? <span dir="ltr">{form.phone}</span> : null}</Row>
        <Row label="מועד">{when}</Row>
        <Row label="מיקום">{place}</Row>
      </dl>
      {attention > 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-board-match-soft px-2.5 py-1.5 text-[12px] font-semibold text-board-match">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {attention} פרטים ממתינים לאישור או חסרים
        </p>
      )}
    </div>
  );
}