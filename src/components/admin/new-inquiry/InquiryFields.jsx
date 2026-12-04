import { Input } from "@/components/ui/input";
import InquiryField from "./InquiryField";

const GROUPS = [
  {
    title: "הלקוח",
    fields: [
      { key: "orgName", label: "שם הארגון / הלקוח", required: true, placeholder: "לדוגמה: עמותת רסטארט", span: true },
      { key: "phone", label: "טלפון איש הקשר", required: true, placeholder: "050-1234567", ltr: true },
      { key: "contactName", label: "שם איש הקשר", placeholder: "אופציונלי" },
    ],
  },
  {
    title: "ההרצאה",
    fields: [
      { key: "topic", label: "נושא ההרצאה", placeholder: "לדוגמה: שיקום וחוסן", span: true },
      { key: "date", label: "תאריך", type: "date" },
      { key: "time", label: "שעה", type: "time" },
      { key: "location", label: "מיקום", placeholder: "כתובת או אזור" },
      { key: "audience", label: "קהל", placeholder: "לדוגמה: סטודנטים, עובדים" },
      { key: "participants", label: "מספר משתתפים", type: "number", placeholder: "50" },
      { key: "fee", label: "מחיר ללקוח (₪)", type: "number", placeholder: "2500" },
    ],
  },
];

export default function InquiryFields({ form, set, missingKeys, errors }) {
  return (
    <div className="space-y-5">
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h3 className="mb-2.5 text-[15px] font-bold text-foreground">{g.title}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {g.fields.map((f) => (
              <InquiryField
                key={f.key}
                label={f.label}
                required={f.required}
                missing={missingKeys.has(f.key)}
                error={errors[f.key]}
                className={f.span ? "sm:col-span-2" : ""}
              >
                <Input
                  type={f.type || "text"}
                  min={f.type === "number" ? 0 : undefined}
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  dir={f.ltr ? "ltr" : undefined}
                  aria-invalid={!!errors[f.key]}
                  className={`h-10 ${errors[f.key] ? "border-destructive" : ""}`}
                />
              </InquiryField>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}