import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil, Tags } from "lucide-react";
import { toast } from "sonner";
import MultiSelectDropdown from "@/components/contact-form/MultiSelectDropdown";
import { getMyValues, setMyValues } from "@/lib/lecturer-change-fns";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";

const Tag = ({ children }) => (
  <span className="rounded-md border border-primary/25 bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-foreground">{children}</span>
);

// הערכים של המרצה — כתגיות ברורות, באותה שפה כמו בעמוד המרצה אצל הצוות.
// עיפרון פותח בחירה של עד 5 ערכים. השמירה נכנסת לתוקף מיד (בלי אישור), והצוות מקבל על כך התראה —
// ראו src/lib/lecturer-change-fns.js.
export function MyValues({ values = [] }) {
  const load = useServerFn(getMyValues);
  const save = useServerFn(setMyValues);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  const reload = () => load().then(setData).catch(() => setData(null));
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (id) => data?.values.find((v) => v.id === id)?.name;
  const current = data ? data.selected.map(nameOf).filter(Boolean) : values;

  const startEdit = () => {
    setSelected(data.selected);
    setEditing(true);
  };

  const submit = async () => {
    setSaving(true);
    const res = await save({ data: { value_ids: selected } }).catch(() => ({ ok: false }));
    setSaving(false);
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "השמירה נכשלה, נסו שוב");
    setData((prev) => ({ ...prev, selected: res.selected }));
    setEditing(false);
    toast.success("הערכים עודכנו");
  };

  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <Tags className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">הערכים שלי</h3>
        {data && !editing && (
          <button
            type="button"
            onClick={startEdit}
            aria-label="עריכת הערכים"
            title="עריכת הערכים"
            className="flex h-7 w-7 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {current.length === 0 ? <span className="text-sm text-muted-foreground">עוד לא הוגדרו ערכים</span> : current.map((v) => <Tag key={v}>{v}</Tag>)}
      </div>

      {editing && (
        <div className="mt-3 max-w-md">
          <MultiSelectDropdown
            id="my-values"
            value={selected}
            items={data.values}
            onChange={setSelected}
            max={MAX_LECTURER_VALUES}
            placeholder={`בחירת עד ${MAX_LECTURER_VALUES} ערכים`}
            searchPlaceholder="חיפוש ערך"
            emptyText="לא נמצא ערך כזה"
            clearLabel="ניקוי"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">אפשר לבחור עד {MAX_LECTURER_VALUES} ערכים</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={submit} disabled={saving || selected.length === 0} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} שמירה
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">ביטול</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyValues;
