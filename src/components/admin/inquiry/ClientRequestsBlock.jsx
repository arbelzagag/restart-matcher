import { useQuery } from "@tanstack/react-query";
import { getContactForm } from "@/lib/contact-form-fns";
import ValueChips from "@/components/contact-form/ValueChips";
import LecturerMultiSelect from "@/components/contact-form/LecturerMultiSelect";

// בקשות הלקוח: הערכים מהקטלוג המשותף והמרצים המועדפים (עריכה), ותשובות הטופס הציבורי כפי שנשלחו.
export default function ClientRequestsBlock({ form, set, formAnswers = [] }) {
  const { data } = useQuery({ queryKey: ["contact-form-options"], queryFn: () => getContactForm(), staleTime: 5 * 60 * 1000 });
  return (
    <section className="space-y-6">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">בקשות הלקוח</h2>
      <div>
        <div className="mb-1.5 text-[14px] font-semibold text-foreground">ערכים שחשובים ללקוח</div>
        <ValueChips id="inq-values" value={form.valueIds} values={data?.values || []} onChange={(v) => set("valueIds", v)} />
      </div>
      <div>
        <div className="mb-1.5 text-[14px] font-semibold text-foreground">מרצים מועדפים</div>
        <LecturerMultiSelect id="inq-lecturers" value={form.preferredIds} lecturers={data?.lecturers || []} onChange={(v) => set("preferredIds", v)} />
      </div>
      {formAnswers.length > 0 && (
        <div className="rounded-2xl bg-muted/50 p-5">
          <div className="text-[13px] font-bold text-foreground">כל התשובות מהטופס</div>
          <dl className="mt-3 divide-y divide-border/60">
            {formAnswers.map((a, i) => (
              <div key={i} className="grid gap-1 py-2.5 sm:grid-cols-[14rem_1fr] sm:gap-4">
                <dt className="text-[13px] text-muted-foreground">{a.question}</dt>
                <dd className="whitespace-pre-wrap text-[14px] font-medium text-foreground">{a.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}