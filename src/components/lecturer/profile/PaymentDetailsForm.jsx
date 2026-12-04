import { Lock, ShieldCheck } from "lucide-react";
import { SectionCard } from "@/components/lecturer/profile/ProfileSection";

// פרטי תשלום — לקריאה בלבד. שינוי נעשה רק דרך בקשת עדכון מהצוות, שהמרצה מאשר בהודעה שמעל.
export function PaymentDetailsForm({ profile }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/60 p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <p className="text-right text-[13px] leading-6 text-muted-foreground">
          הפרטים האלה משמשים להעברת התשלום ולמסמכי הנהלת חשבונות בלבד. לשינוי פרטי התשלום יש לפנות לניר —
          בקשת העדכון תופיע כאן לאישורך, והפרטים יתעדכנו רק אחרי שתאשר/י אותה.
        </p>
      </div>

      <SectionCard title="חשבון בנק" description="התשלום עבור הרצאות מועבר לחשבון הזה">
        <dl className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="שם בעל החשבון" value={profile.account_holder} />
          <ReadOnly label="בנק" value={profile.bank_name} />
          <ReadOnly label="סניף" value={[profile.bank_branch, profile.bank_branch_name].filter(Boolean).join(" — ")} />
          <ReadOnly label="מספר חשבון" value={profile.bank_account_number} />
        </dl>
      </SectionCard>

      <SectionCard title="פרטי חשבונית / קבלה" description="למסמכי הנהלת החשבונות בסוף כל חודש">
        <dl className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="סוג עוסק" value={profile.invoice_type} />
          <ReadOnly label="ח.פ / ע.מ" value={profile.business_id} />
          <ReadOnly label="השם שיופיע בחשבונית" value={profile.invoice_name} />
        </dl>
      </SectionCard>
    </div>
  );
}

function ReadOnly({ label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-[13px] text-muted-foreground">
        <Lock className="h-3 w-3" /> {label}
      </dt>
      <dd className={`mt-1 text-[15px] font-medium ${value ? "text-foreground" : "text-muted-foreground/60"}`}>{value || "—"}</dd>
    </div>
  );
}

export default PaymentDetailsForm;