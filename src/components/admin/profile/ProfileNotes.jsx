import { useState } from "react";
import { StickyNote, Check } from "lucide-react";
import AutoTextarea from "@/components/AutoTextarea";

// תיעוד שיחות — שמירה אוטומטית בכל הקלדה. נשמר ב-store ומוצג גם בלוח הראשי.
export function ProfileNotes({ opportunity, onUpdate }) {
  const [value, setValue] = useState(opportunity.callNotes || "");

  const handleChange = (v) => {
    setValue(v);
    onUpdate({ callNotes: v });
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote className="h-5 w-5 text-primary" />
          <h2 className="text-[20px] font-bold text-foreground">תיעוד שיחות והערות</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <Check className="h-3.5 w-3.5 text-green-600" /> נשמר אוטומטית
        </span>
      </div>
      <AutoTextarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="סיכום שיחות עם הלקוח, פרטים נוספים, הערות למעקב..."
        className="mt-4 w-full rounded-lg border border-border p-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </section>
  );
}

export default ProfileNotes;