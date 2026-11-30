import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AutoTextarea from "@/components/AutoTextarea";

// ארגון ואיש קשר נשלפים מהלקוח — לא נערכים כאן.
const FIELDS = [
  { key: "topic", label: "נושא", type: "text" },
  { key: "audience", label: "קהל יעד", type: "longtext" },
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
        <div key={f.key} className={`space-y-1 ${f.type === "longtext" ? "col-span-2" : ""}`}>
          <Label className="text-[13px] text-muted-foreground">{f.label}</Label>
          {f.type === "longtext" ? (
            <AutoTextarea
              minRows={3}
              value={details[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ) : (
            <Input
              type={f.type}
              value={details[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              className="h-9 text-[15px]"
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default OrderDetailsForm;