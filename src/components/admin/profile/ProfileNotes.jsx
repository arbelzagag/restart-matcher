import { useState } from "react";
import { Save, StickyNote, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

// תיעוד שיחות — עריכה עם שמירה מיידית וכפתור שמירה. נשמר ב-store ומוצג גם בלוח הראשי.
export function ProfileNotes({ opportunity, onUpdate }) {
  const [value, setValue] = useState(opportunity.callNotes || "");
  const [savedAt, setSavedAt] = useState(null);

  // שמירה מיידית בכל הקלדה.
  const handleChange = (v) => {
    setValue(v);
    onUpdate({ callNotes: v });
  };

  const handleSave = () => {
    onUpdate({ callNotes: value });
    setSavedAt(new Date());
    toast.success("ההערה נשמרה");
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote className="h-5 w-5 text-primary" />
          <h2 className="text-[20px] font-bold text-foreground">תיעוד שיחות והערות</h2>
        </div>
        <button onClick={handleSave} className="btn-secondary">
          <Save className="h-4 w-4" /> שמירה
        </button>
      </div>
      <textarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="סיכום שיחות עם הלקוח, פרטים נוספים, הערות למעקב..."
        className="mt-4 w-full rounded-lg border border-border p-3 text-[15px] leading-relaxed min-h-[120px] focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {savedAt && (
        <div className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
          נשמר ב-{savedAt.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
    </section>
  );
}

export default ProfileNotes;