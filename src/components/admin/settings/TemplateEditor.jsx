import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { saveMessageTemplate } from "@/lib/settings-fns";
import { TEMPLATES, defaultTemplate, fillLines } from "@/lib/message-templates";

// ערכים לדוגמה בתצוגה המקדימה.
const SAMPLE = {
  "שם_מרצה": "דנה כהן", "שם_איש_קשר": "רונית ישראלי", "ארגון": "חברת דוגמה", "מרצה": "דנה כהן", "נושא": "חוסן",
  "תאריך": "24/12/2026", "שעה": "11:00", "מיקום": "תל אביב", "איש_קשר": "רונית ישראלי · 050-1234567",
  "שכר": "₪750", "מחיר": "₪1,000", "קישור": "https://…/lecturer/lectures",
};
const fieldCls = "w-full rounded-lg border border-border bg-background px-3 py-2 text-[13.5px] focus:border-primary focus:outline-none";

// עריכת תבנית הודעה אחת: נושא (במייל), תוכן, הוספת משתנים, תצוגה מקדימה, שמירה וחזרה לנוסח המקורי.
export default function TemplateEditor({ templateKey, initial }) {
  const meta = TEMPLATES[templateKey];
  const save = useServerFn(saveMessageTemplate);
  const [tpl, setTpl] = useState(initial);
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);

  const insert = (key) => {
    const el = bodyRef.current;
    const token = `{{${key}}}`;
    const s = el?.selectionStart ?? tpl.body.length;
    const e = el?.selectionEnd ?? tpl.body.length;
    setTpl((t) => ({ ...t, body: t.body.slice(0, s) + token + t.body.slice(e) }));
  };
  const onSave = async () => {
    setBusy(true);
    const res = await save({ data: { key: templateKey, body: tpl.body, ...(meta.hasSubject ? { subject: tpl.subject } : {}) } }).catch(() => null);
    setBusy(false);
    if (res?.ok) toast.success("התבנית נשמרה");
    else toast.error(Object.values(res?.errors || {})[0] || "התבנית לא נשמרה — נסו שוב");
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <h3 className="text-[15.5px] font-bold text-foreground">{meta.title}</h3>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11.5px] font-bold text-primary">{meta.who}</span>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          {meta.hasSubject && (
            <label className="block text-[12px] font-semibold text-muted-foreground">נושא
              <input value={tpl.subject} onChange={(e) => setTpl({ ...tpl, subject: e.target.value })} maxLength={200} className={`${fieldCls} mt-0.5 font-semibold text-foreground`} />
            </label>
          )}
          <label className="block text-[12px] font-semibold text-muted-foreground">תוכן
            <textarea ref={bodyRef} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} rows={meta.hasSubject ? 9 : 4} maxLength={4000}
              className={`${fieldCls} mt-0.5 resize-y leading-relaxed text-foreground`} />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {meta.vars.map((v) => (
              <button key={v.key} type="button" onClick={() => insert(v.key)}
                className="rounded-full border border-border px-2.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary">+ {v.label}</button>
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-accent/50 p-3 text-[13.5px]">
          <p className="text-[12px] font-bold text-primary">תצוגה מקדימה (עם ערכים לדוגמה)</p>
          {meta.hasSubject && <p className="mt-1 font-semibold text-foreground">{fillLines(tpl.subject, SAMPLE)}</p>}
          <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground">{fillLines(tpl.body, SAMPLE)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => setTpl(defaultTemplate(templateKey))} className="btn-ghost h-9 text-[13.5px]">
          <RotateCcw className="h-4 w-4" /> חזרה לנוסח המקורי
        </button>
        <button type="button" onClick={onSave} disabled={busy || !tpl.body.trim() || (meta.hasSubject && !tpl.subject.trim())} className="btn-primary mr-auto h-9 text-[14px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} שמירת התבנית
        </button>
      </div>
    </section>
  );
}
