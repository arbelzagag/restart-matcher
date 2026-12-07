import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import FieldEditorRow from "@/components/contact-form/FieldEditorRow";
import EmbedCodeCard from "@/components/contact-form/EmbedCodeCard";
import PublicContactForm from "@/components/contact-form/PublicContactForm";
import { saveContactForm } from "@/lib/contact-form-fns";

const INPUT = "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-[15px] focus:border-primary focus:outline-none";
const TEXTS = [
  ["title", "כותרת הטופס"],
  ["description", "תיאור קצר"],
  ["submit_label", "טקסט כפתור השליחה"],
  ["success_message", "הודעה אחרי שליחה"],
];

export default function FormBuilder({ initial }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const save = useServerFn(saveContactForm);
  const setFields = (fields) => setForm((f) => ({ ...f, fields }));

  const move = (i, d) => { const a = [...form.fields]; [a[i], a[i + d]] = [a[i + d], a[i]]; setFields(a); };
  const addField = () => setFields([...form.fields, { id: `f_${Date.now()}`, label: "שדה חדש", type: "text", required: false, options: [], maps_to: "" }]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await save({ data: form });
      if (res.ok) toast.success("הטופס נשמר ועודכן באתר");
      else toast.error("הטופס לא נשמר", { description: res.error });
    } catch {
      toast.error("הטופס לא נשמר", { description: "יש לוודא שלכל שדה יש שם, ושהכותרת וטקסט הכפתור מלאים" });
    }
    setSaving(false);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[17px] font-bold text-foreground">טקסטים</h2>
          <div className="mt-4 space-y-3">
            {TEXTS.map(([k, label]) => (
              <label key={k} className="block">
                <span className="mb-1 block text-[13px] font-semibold text-muted-foreground">{label}</span>
                <input value={form[k] || ""} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className={INPUT} />
              </label>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[17px] font-bold text-foreground">שדות הטופס</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">חובה שדה שממופה לשם, לאימייל ולטלפון. אותו יעד לא יכול להופיע פעמיים</p>
          <div className="mt-4 space-y-3">
            {form.fields.map((f, i) => (
              <FieldEditorRow key={f.id} field={f} index={i} total={form.fields.length}
                onChange={(nf) => setFields(form.fields.map((x, j) => (j === i ? nf : x)))}
                onMove={(d) => move(i, d)} onRemove={() => setFields(form.fields.filter((_, j) => j !== i))} />
            ))}
          </div>
          <button type="button" onClick={addField} className="btn-ghost mt-3 w-full"><Plus className="h-4 w-4" /> הוספת שדה</button>
        </section>
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary h-12 w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} שמירת הטופס
        </button>
        <EmbedCodeCard />
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <div className="mb-2 text-[13px] font-semibold text-muted-foreground">תצוגה מקדימה</div>
        <div className="rounded-3xl bg-muted/50 p-3">
          <PublicContactForm config={form} onSubmit={async () => ({ ok: false, errors: { _form: "זו תצוגה מקדימה — השליחה פעילה בטופס עצמו" } })} />
        </div>
      </div>
    </div>
  );
}