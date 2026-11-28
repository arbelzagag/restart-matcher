import { useState } from "react";
import { Save, CheckCircle2, Edit3, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [
  { key: "org", label: "ארגון", type: "text" },
  { key: "contact", label: "איש קשר", type: "text" },
  { key: "topic", label: "נושא ההרצאה", type: "text" },
  { key: "audience", label: "קהל יעד", type: "text" },
  { key: "date", label: "תאריך מבוקש", type: "date" },
  { key: "time", label: "שעה", type: "time" },
  { key: "participants", label: "מספר משתתפים", type: "number" },
  { key: "fee", label: "מחיר ללקוח (₪)", type: "number" },
  { key: "source", label: "מקור הפנייה", type: "text" },
];

// פרטי ההזמנה — עריכה מלאה עם שמירה מיידית + כפתור שמירה.
export function ProfileOrderDetails({ opportunity, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...opportunity });
  const [savedAt, setSavedAt] = useState(null);

  const set = (key, val) =>
    setDraft((d) => ({
      ...d,
      [key]: FIELDS.find((f) => f.key === key)?.type === "number" ? Number(val) || 0 : val,
    }));

  const handleStartEdit = () => {
    setDraft({ ...opportunity });
    setEditing(true);
  };

  // שמירה מיידית — מעדכן את ה-store בכל שינוי.
  const handleImmediateChange = (key, val) => {
    set(key, val);
    const cleanVal = FIELDS.find((f) => f.key === key)?.type === "number" ? Number(val) || 0 : val;
    onUpdate({ [key]: cleanVal });
  };

  const handleSave = () => {
    onUpdate(draft);
    setSavedAt(new Date());
    setEditing(false);
    toast.success("הפרטים נשמרו");
  };

  const handleCancel = () => {
    setDraft({ ...opportunity });
    setEditing(false);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <h2 className="text-[20px] font-bold text-foreground">פרטי ההזמנה</h2>
        </div>
        {!editing ? (
          <button onClick={handleStartEdit} className="btn-ghost">
            <Edit3 className="h-4 w-4" /> עריכה
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={handleCancel} className="btn-ghost">
              ביטול
            </button>
            <button onClick={handleSave} className="btn-primary">
              <Save className="h-4 w-4" /> שמירה
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {FIELDS.map((f) => (
            <div key={f.key} className="space-y-1">
              <Label className="text-[13px] text-muted-foreground">{f.label}</Label>
              <Input
                type={f.type}
                value={draft[f.key] ?? ""}
                onChange={(e) => handleImmediateChange(f.key, e.target.value)}
                className="h-9 text-[15px]"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-x-6">
          {FIELDS.map((f) => (
            <DetailField key={f.key} label={f.label} value={formatValue(f, opportunity[f.key])} />
          ))}
        </div>
      )}

      {savedAt && !editing && (
        <div className="mt-3 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
          נשמר ב-{savedAt.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
    </section>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2.5 last:border-0">
      <span className="text-[14px] text-muted-foreground">{label}</span>
      <span className="text-[16px] font-semibold text-foreground">{value}</span>
    </div>
  );
}

function formatValue(f, v) {
  if (v == null || v === "") return "—";
  if (f.type === "date") {
    const [y, m, d] = String(v).split("-");
    return `${d}/${m}/${y}`;
  }
  if (f.key === "fee") return `₪${Number(v).toLocaleString()}`;
  if (f.key === "participants") return String(v);
  return String(v);
}

export default ProfileOrderDetails;