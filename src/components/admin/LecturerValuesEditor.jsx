import { LinesSkeleton } from "@/components/Rows";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { adminLoadLecturerValues, adminSetLecturerValues, MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";
import MultiSelectDropdown from "@/components/contact-form/MultiSelectDropdown";

// תגיות הערכים של המרצה — ניר בוחר עד 5. onSaved מקבל את שמות הערכים החדשים.
export default function LecturerValuesEditor({ lecturerId, topics, onSaved }) {
  const load = useServerFn(adminLoadLecturerValues);
  const setValues = useServerFn(adminSetLecturerValues);
  const [editing, setEditing] = useState(false);
  const [options, setOptions] = useState(null);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    load({ data: { lecturer_id: lecturerId } }).then((r) => { setOptions(r.values); setSelected(r.selected); });
  }, [editing, lecturerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setSaving(true);
    const res = await setValues({ data: { lecturer_id: lecturerId, value_ids: selected } }).catch(() => ({ ok: false }));
    setSaving(false);
    if (!res.ok) return toast.error(Object.values(res.errors || {})[0] || "השמירה נכשלה, נסו שוב");
    onSaved(options.filter((v) => selected.includes(v.id)).map((v) => v.name));
    setEditing(false);
    toast.success("הערכים עודכנו");
  };

  if (!editing) {
    return (
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {topics.length === 0 && <span className="text-sm text-muted-foreground">עוד לא הוגדרו ערכים</span>}
        {topics.map((t) => (
          <span key={t} className="rounded-md border border-border bg-card px-2.5 py-1 text-[13px] font-medium text-muted-foreground">{t}</span>
        ))}
        <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-primary hover:bg-accent">
          <Pencil className="h-3.5 w-3.5" /> עריכת ערכים
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 max-w-md">
      {!options ? (
        <LinesSkeleton lines={2} />
      ) : (
        <>
          <MultiSelectDropdown id="lecturer-values" value={selected} items={options} onChange={setSelected} max={MAX_LECTURER_VALUES}
            placeholder={`בחירת עד ${MAX_LECTURER_VALUES} ערכים`} searchPlaceholder="חיפוש ערך" emptyText="לא נמצא ערך כזה" clearLabel="ניקוי" />
          <p className="mt-1.5 text-xs text-muted-foreground">לכל מרצה עד {MAX_LECTURER_VALUES} ערכים</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={save} disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} שמירה
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">ביטול</button>
          </div>
        </>
      )}
    </div>
  );
}