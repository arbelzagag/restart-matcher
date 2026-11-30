import { useEffect, useState } from "react";
import { Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import AutoTextarea from "@/components/AutoTextarea";

// הערות פנימיות על המרצה — שדה טקסט אחד ברשומת המרצה (internal_notes).
export function LecturerNotes({ record, onSave }) {
  const [text, setText] = useState(record?.internal_notes || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setText(record?.internal_notes || ""); }, [record?.internal_notes]);

  if (!record?.id) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-5 text-center text-[14px] text-muted-foreground">
        הערות זמינות לאחר יצירת רשומת מרצה במסד.
      </div>
    );
  }

  const submit = async () => {
    setSaving(true);
    try {
      await onSave({ internal_notes: text });
      setSaved(true);
    } catch (err) {
      toast.error(err?.fieldErrors ? Object.values(err.fieldErrors)[0] : "השמירה נכשלה — נסה שוב");
    } finally {
      setSaving(false);
    }
  };

  const dirty = text !== (record.internal_notes || "");

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-[16px] font-bold text-foreground">הערות פנימיות</h2>
      <AutoTextarea
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved(false); }}
        placeholder="הערות פנימיות על המרצה…"
        minRows={5}
        className="w-full rounded-[10px] border border-border bg-background px-3 py-2.5 text-[15px] text-foreground outline-none transition-colors focus:border-primary"
      />
      <div className="mt-2 flex items-center justify-end gap-3">
        {saved && !dirty && (
          <span className="flex items-center gap-1 text-[13px] text-primary"><Check className="h-4 w-4" /> נשמר</span>
        )}
        <button type="button" onClick={submit} disabled={!dirty || saving} className="btn-primary">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          שמירה
        </button>
      </div>
    </div>
  );
}

export default LecturerNotes;