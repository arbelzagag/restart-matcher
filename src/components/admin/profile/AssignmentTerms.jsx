import { Checkbox } from "@/components/ui/checkbox";

// אישור הלקוח לפרטים — תנאי קיים לשיבוץ הסופי.
export default function AssignmentTerms({ clientApproved, setClientApproved }) {
  return (
    <label className="flex min-h-[36px] w-fit cursor-pointer items-center gap-2.5 text-[14px] font-semibold text-foreground">
      <Checkbox checked={clientApproved} onCheckedChange={(v) => setClientApproved(v === true)} />
      הלקוח אישר את הפרטים
    </label>
  );
}
