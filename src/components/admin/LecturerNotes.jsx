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
      <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground md:p-8">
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
    <div className="lp-card lp-card-d4 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
      <h2 className="mb-5 text-lg font-bold text-foreground">הערות פנימיות</h2>
      <AutoTextarea
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved(false); }}
        placeholder="הערות פנימיות על המרצה…"
        minRows={5}
        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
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