import { Checkbox } from "@/components/ui/checkbox";

// אישור הלקוח לפרטים — תנאי קיים לשיבוץ הסופי. המחיר וסימון ״ללא חיוב״ — באזור השלמת הפרטים.
export default function AssignmentTerms({ clientApproved, setClientApproved }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border px-3.5 py-3 text-[14px] font-semibold text-foreground">
      <Checkbox checked={clientApproved} onCheckedChange={(v) => setClientApproved(v === true)} />
      הלקוח אישר את הפרטים המוצגים
    </label>
  );
}