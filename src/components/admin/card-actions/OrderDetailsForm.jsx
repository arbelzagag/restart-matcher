import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [
  { key: "org", label: "ארגון", type: "text" },
  { key: "contact", label: "איש קשר", type: "text" },
  { key: "topic", label: "נושא", type: "text" },
  { key: "audience", label: "קהל יעד", type: "text" },
  { key: "date", label: "תאריך", type: "date" },
  { key: "time", label: "שעה", type: "time" },
  { key: "participants", label: "משתתפים", type: "number" },
  { key: "fee", label: "מחיר (₪)", type: "number" },
];

export function OrderDetailsForm({ details, onChange }) {
  const set = (key, val) =>
    onChange({ ...details, [key]: FIELDS.find((f) => f.key === key)?.type === "number" ? Number(val) || 0 : val });

  return (
    <div className="grid grid-cols-2 gap-3">
      {FIELDS.map((f) => (
        <div key={f.key} className="space-y-1">
          <Label className="text-[13px] text-muted-foreground">{f.label}</Label>
          <Input
            type={f.type}
            value={details[f.key] ?? ""}
            onChange={(e) => set(f.key, e.target.value)}
            className="h-9 text-[15px]"
          />
        </div>
      ))}
    </div>
  );
}

export default OrderDetailsForm;