import { Checkbox } from "@/components/ui/checkbox";

// תנאי השיבוץ הסופי: מחיר ללקוח (או ״ללא חיוב ללקוח״) ואישור הלקוח לפרטים — מוצגים בנפרד.
export default function AssignmentTerms({ fee, noCharge, setNoCharge, clientApproved, setClientApproved }) {
  const hasFee = fee != null && fee !== "";
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <div className="mb-1 text-[14px] font-bold text-foreground">המחיר ללקוח</div>
        {hasFee ? (
          <div className="text-[16px] font-bold text-foreground">₪{Number(fee).toLocaleString("he-IL")}</div>
        ) : (
          <>
            <p className="text-[13px] text-amber-700">המחיר עדיין פתוח. לפני השיבוץ יש להזין מחיר שסוכם בתיק הפנייה, או לסמן:</p>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-foreground">
              <Checkbox checked={noCharge} onCheckedChange={(v) => setNoCharge(v === true)} />
              ללא חיוב ללקוח
            </label>
          </>
        )}
      </div>
      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <div className="mb-1 text-[14px] font-bold text-foreground">אישור הלקוח</div>
        <label className="flex cursor-pointer items-center gap-2 text-[14px] text-foreground">
          <Checkbox checked={clientApproved} onCheckedChange={(v) => setClientApproved(v === true)} />
          הלקוח אישר את הפרטים המוצגים
        </label>
      </div>
    </div>
  );
}