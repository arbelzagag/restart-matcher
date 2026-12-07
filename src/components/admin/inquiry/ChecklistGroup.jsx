import { useState } from "react";
import { BookOpen, CalendarClock, Check, ChevronDown, Loader2, Pencil, Receipt, User, Users, X } from "lucide-react";
import { isFilled } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import ChecklistRow from "./ChecklistRow";
import FieldInput from "./FieldInput";

const ICONS = {
  "פרטי הלקוח": User,
  "תוכן ההרצאה": BookOpen,
  "מועד ומיקום": CalendarClock,
  "קהל ומשתתפים": Users,
  "פרטי העסקה": Receipt,
};

// תצוגה מקדימה בקבוצה מכווצת — הערכים הרלוונטיים ביותר של אותה קבוצה.
const PREVIEW = {
  "פרטי הלקוח": ["orgName", "contactName"],
  "תוכן ההרצאה": ["topic"],
  "מועד ומיקום": ["date", "time", "location"],
  "קהל ומשתתפים": ["participants"],
  "פרטי העסקה": ["fee"],
};

const display = (field, form) => {
  const v = String(form[field.key] ?? "").trim();
  if (field.type === "date") return v.split("-").reverse().join("/");
  if (field.type === "choice") return (field.options || []).find((o) => o.value === v)?.label || v;
  if (field.type === "number") return `₪${v}`;
  return v;
};

// קבוצת מידע: תצוגה קריאה כברירת מחדל, ומעבר לעריכה בלחיצה על ״עריכה״.
// אותה שמירה ואותם אימותים — רק המצב החזותי משתנה.
export default function ChecklistGroup({
  group, form, confirmed, set, toggle, errors, skip, excluded = [], extra, footer,
  open, onToggle, attention, variant = "card", tone, editable = false, onSave, snapshot, restore,
}) {
  const [editing, setEditing] = useState(false);
  const [snap, setSnap] = useState(null);
  const [saving, setSaving] = useState(false);
  const panel = variant === "panel";
  const readOnly = editable && !editing;
  const keys = group.fields.map((f) => f.key);

  const fields = group.fields.filter((f) => !skip?.includes(f.key));
  const items = fields.filter((f) => !excluded.includes(f.key) && !f.optional);
  const done = items.filter((f) => confirmed.includes(f.key) && isFilled(form, f.key)).length;
  const complete = items.length > 0 && done === items.length;
  const Icon = ICONS[group.title];
  const preview = (PREVIEW[group.title] || [])
    .map((k) => fields.find((f) => f.key === k))
    .filter((f) => f && String(form[f.key] ?? "").trim())
    .map((f) => ({ key: f.key, label: f.label, value: display(f, form) }));
  const valuesCount = (form.valueIds || []).length;

  const startEdit = () => {
    setSnap(snapshot?.(keys) ?? null);
    setEditing(true);
  };
  const cancel = () => {
    if (snap) restore?.(snap);
    setSnap(null);
    setEditing(false);
  };
  const save = async () => {
    setSaving(true);
    const ok = await onSave?.();
    setSaving(false);
    if (ok === false) return;
    setSnap(null);
    setEditing(false);
  };

  return (
    <section
      className={cn(
        panel ? "border-t border-border/60 first:border-t-0" : "overflow-hidden rounded-xl border border-border bg-card"
      )}
    >
      <div className={cn("flex items-center gap-2", panel ? "py-2" : cn("px-4 py-2.5", tone?.soft))}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-right"
        >
          <ChevronDown
            className={cn(
              "shrink-0 text-muted-foreground transition-transform duration-200",
              panel ? "h-3.5 w-3.5" : "h-4 w-4",
              !open && "-rotate-90"
            )}
          />
          {Icon && !panel && <Icon className={cn("h-4 w-4 shrink-0", tone?.text)} strokeWidth={1.9} />}
          <h2 className={cn("truncate text-foreground", panel ? "text-[13px] font-bold" : "text-[16px] font-semibold")}>
            {group.title}
          </h2>
          {complete && !editing && (
            <span className="ms-1 inline-flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-[hsl(144_56%_30%)]">
              <Check className="h-3 w-3" strokeWidth={3} /> אושר
            </span>
          )}
          {attention && !complete && (
            <span
              title="דורש טיפול"
              aria-label="דורש טיפול"
              className="ms-1 h-2 w-2 shrink-0 rounded-full bg-destructive"
            />
          )}
        </button>

        {editable && open && (
          <div className="flex shrink-0 items-center gap-1">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" strokeWidth={3} />}
                  שמירה
                </button>
                <button
                  type="button"
                  onClick={cancel}
                  disabled={saving}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                >
                  <X className="h-3 w-3" /> ביטול
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startEdit}
                aria-label={`עריכת ${group.title}`}
                title="עריכה"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card/70 hover:text-primary"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {!open && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] leading-tight",
            panel ? "pb-2.5" : "border-t border-border/50 px-4 py-2"
          )}
        >
          {preview.map((p) => (
            <span key={p.key} className="inline-flex min-w-0 items-baseline gap-1">
              <span className="shrink-0 text-muted-foreground">{p.label}:</span>
              <span className="truncate font-semibold text-foreground">{p.value}</span>
            </span>
          ))}
          {group.title === "תוכן ההרצאה" && valuesCount > 0 && (
            <span className="inline-flex items-baseline gap-1">
              <span className="text-muted-foreground">ערכים:</span>
              <span className="font-semibold text-foreground">{valuesCount}</span>
            </span>
          )}
          {!preview.length && !(group.title === "תוכן ההרצאה" && valuesCount > 0) && (
            <span className="text-muted-foreground/70">אין מידע שהוזן</span>
          )}
          {attention && !complete && <span className="font-semibold text-destructive">חסר מידע</span>}
        </div>
      )}

      {open && (
        <div
          className={cn(
            "grid gap-x-6 gap-y-2.5",
            panel ? "pb-3" : "border-t border-border/50 px-4 py-3 sm:grid-cols-2"
          )}
        >
          {fields.map((f) => (
            <ChecklistRow
              key={f.key}
              field={f}
              value={form[f.key]}
              has={isFilled(form, f.key)}
              confirmed={confirmed.includes(f.key)}
              onToggle={() => toggle(f.key)}
              error={errors[f.key]}
              fixed={excluded.includes(f.key)}
              required={!f.optional && !excluded.includes(f.key)}
              wide={f.type === "textarea"}
              readOnly={readOnly}
            >
              <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} invalid={!!errors[f.key]} />
              {extra?.[f.key]}
            </ChecklistRow>
          ))}
          {footer && (
            <div className="min-w-0 sm:col-span-2">
              {typeof footer === "function" ? footer({ readOnly }) : footer}
            </div>
          )}
        </div>
      )}
    </section>
  );
}