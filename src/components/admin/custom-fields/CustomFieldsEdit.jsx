import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import CustomFieldForm from "./CustomFieldForm";
import CustomFieldInput from "./CustomFieldInput";

export const OneOnly = () => <span className="whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[12px] font-normal text-muted-foreground">רק אצל המרצה הזה</span>;
const Shared = () => <span className="whitespace-nowrap rounded-full bg-accent px-2 py-0.5 text-[12px] font-normal text-accent-foreground">גם המרצה רואה וממלא</span>;
const LINK = "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[14px] font-semibold text-primary hover:bg-accent";

// השדות שאדמין הוסיף לאזור הזה בכרטיס, והוספה או עריכה שלהם באותו מקום.
export default function CustomFieldsEdit({ section, custom }) {
  const [open, setOpen] = useState(null); // "new" | מזהה השדה שבעריכה
  const [showHidden, setShowHidden] = useState(false);
  const mine = custom.fields.filter((f) => f.section === section);
  const hidden = mine.filter((f) => f.hidden);
  const close = () => setOpen(null);

  const restore = async (f) => {
    const res = await custom.update({ id: f.id, hidden: false });
    if (!res.ok) return toast.error(Object.values(res.errors)[0]);
    toast.success(`״${f.label}״ חזר לכרטיס`);
  };
  const hide = async (f) => {
    const res = await custom.update({ id: f.id, hidden: true });
    if (!res.ok) return res;
    close();
    toast.success(`״${f.label}״ ${f.recordId ? "הוסתר" : "הוסתר אצל כל המרצים"}`, { duration: 10000, action: { label: "ביטול", onClick: () => restore(f) } });
    return res;
  };

  return (
    <>
      {mine.filter((f) => !f.hidden).map((f) => (open === f.id ? (
        <CustomFieldForm key={f.id} field={f} onClose={close} onHide={() => hide(f)}
          onSubmit={({ label, options, forAll, shared }) => custom.update({ id: f.id, label, shared, ...(forAll && f.recordId ? { forAll } : {}), ...(f.type === "choice" ? { options } : {}) })} />
      ) : (
        <CustomFieldInput key={f.id} field={f} save={custom.save} saved={custom.values[f.id] || ""} onSaved={custom.setValue}
          action={(<>
            {f.recordId && <OneOnly />}
            {f.shared && <Shared />}
            <button type="button" onClick={() => setOpen(f.id)} aria-label={`עריכת השדה ${f.label}`} title="עריכת השדה" className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-primary">
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </>)} />
      )))}
      {open === "new" && <CustomFieldForm onClose={close} onSubmit={(data) => custom.add({ ...data, section })} />}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        {open !== "new" && <button type="button" onClick={() => setOpen("new")} className={LINK}><Plus className="h-4 w-4" /> הוספת שדה</button>}
        {hidden.length > 0 && (
          <button type="button" aria-expanded={showHidden} onClick={() => setShowHidden((v) => !v)} className="rounded-lg px-2 py-1.5 text-[14px] text-muted-foreground hover:bg-accent">שדות מוסתרים ({hidden.length})</button>
        )}
      </div>
      {showHidden && hidden.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border sm:col-span-2">
          {hidden.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[15px]">
              {f.label}
              <button type="button" onClick={() => restore(f)} aria-label={`החזרת השדה ${f.label}`} className={LINK}>החזרה לכרטיס</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
