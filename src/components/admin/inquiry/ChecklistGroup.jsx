import { useEffect, useState } from "react";
import { BookOpen, CalendarClock, Check, ChevronDown, Loader2, Pencil, Receipt, User, Users, X } from "lucide-react";
import { isFilled } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import ChecklistRow from "./ChecklistRow";
import FieldInput from "./FieldInput";
import { FOLD_HEAD, FoldPreview, FoldTitle, SIDE_CARD } from "./FoldCard";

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
// actions — פעולות קבועות בכותרת, נגישות גם כשהקבוצה מכווצת. extraKeys — ערכים נוספים שחוזרים לקדמותם בביטול עריכה.
// extraPreview — שורות נוספות לתצוגה המקדימה בכרטיס צד סגור ({ key, label, value }).
// completed — הרצאה שהתקיימה: בלי חיווי חובה ואישור. hidePreview — בלי תצוגה מקדימה כשהמידע מוצג בסיכום.
export default function ChecklistGroup({
  group, form, confirmed, set, errors, skip, excluded = [], extra, footer,
  open: openProp, onToggle, attention, extraPreview = [], emptyPreview, variant = "card", tone, editable = false, onSave, snapshot, restore, label,
  actions, extraKeys = [], completed = false, hidePreview = false, editSignal = 0, anchorId, starKeys = null, neededKeys = null,
}) {
  const [editing, setEditing] = useState(false);
  const [snap, setSnap] = useState(null);
  const [saving, setSaving] = useState(false);
  // panel — חלק בתוך כרטיס משותף, תמיד פתוח (הכרטיס כולו הוא שמתקפל); side — כרטיס לבן ושקט בטור הפרטים, הכותרת בצבע האזור; card — הטופס המלא.
  const panel = variant === "panel";
  const side = variant === "side";
  const open = panel || openProp;
  const readOnly = editable && !editing;
  const keys = [...group.fields.map((f) => f.key), ...extraKeys];
  // label — שם תצוגה חלופי (למשל בפאנל ניהול הטיפול); המיפויים הפנימיים נשארים לפי group.title.
  const title = label || group.title;

  const fields = group.fields.filter((f) => !skip?.includes(f.key));
  // neededKeys — מה שנדרש לצעד הבא בשלב הנוכחי (כוכבית ומונה ״פרטים פתוחים״); בלעדיו — כל פרט שאינו רשות.
  const items = fields.filter((f) => (neededKeys ? neededKeys.includes(f.key) : !excluded.includes(f.key) && !f.optional));
  const isNeeded = (f) => items.includes(f) && !(isFilled(form, f.key) && confirmed.includes(f.key));
  const done = items.filter((f) => confirmed.includes(f.key) && isFilled(form, f.key)).length;
  const complete = items.length > 0 && done === items.length;
  // פרטים פתוחים: חובה שטרם אושרה, או שדה קליטה שהתרוקן — מצב טבעי בבירור, לא חסימה.
  // פנייה חדשה (starKeys): רק שדות החובה לפתיחה שעוד ריקים — בדיוק מה שמסומן בכוכבית.
  const openCount = starKeys
    ? fields.filter((f) => starKeys.includes(f.key) && !isFilled(form, f.key)).length
    : items.length - done + fields.filter((f) => excluded.includes(f.key) && !isFilled(form, f.key)).length;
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
  // בקשת עריכה מבחוץ (למשל מפרטי ההרצאה המתוכננת) — אותו מצב עריכה בדיוק.
  useEffect(() => {
    if (editSignal && editable && !editing) startEdit();
  }, [editSignal]); // eslint-disable-line react-hooks/exhaustive-deps
  const cancel = () => {
    if (snap) restore?.(snap);
    setSnap(null);
    setEditing(false);
  };
  // שמירת הקבוצה מאמתת את כל הפרטים המלאים בה — פעולה אחת, בלי אישור נפרד לכל שדה.
  const persist = async () => {
    setSaving(true);
    const ok = await onSave?.(group.fields.map((f) => f.key));
    setSaving(false);
    return ok;
  };
  const save = async () => {
    if ((await persist()) === false) return;
    setSnap(null);
    setEditing(false);
  };
  // פרטים מהטופס הציבורי שהמנהל טרם שמר — אימות בלחיצה אחת, בלי מעבר לעריכה.
  const toVerify = completed ? 0 : items.filter((f) => isFilled(form, f.key) && !confirmed.includes(f.key)).length;

  const narrow = panel || side;
  const verifyButton = toVerify > 0 && (
    <button
      type="button"
      onClick={persist}
      disabled={saving}
      className="inline-flex h-7 items-center gap-1 rounded-md border border-primary/40 bg-card px-2 text-[12px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-50"
    >
      {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" strokeWidth={3} />}
      אימות הפרטים
    </button>
  );
  const verifyLine = narrow && editable && open && !editing && !!verifyButton;
  const openBadge = attention && !complete && !completed && openCount > 0 && (
    <span className="shrink-0 rounded-full bg-card/80 px-1.5 py-px text-[10.5px] font-bold leading-tight text-muted-foreground ring-1 ring-inset ring-border">
      {openCount === 1 ? "פרט אחד פתוח" : `${openCount} פרטים פתוחים`}
    </span>
  );

  return (
    <section
      id={anchorId}
      className={cn(
        "scroll-mt-6",
        panel ? "border-t border-border/60 first:border-t-0" : side ? SIDE_CARD : "overflow-hidden rounded-xl border border-border bg-card"
      )}
    >
      <div className={cn("flex items-center gap-2", narrow && "flex-wrap gap-y-1.5", panel ? "py-2" : side ? FOLD_HEAD : cn("px-4 py-2.5", tone?.soft))}>
        {panel && (
          <h3 className={cn("flex min-w-0 flex-wrap items-center gap-2", editing ? "flex-auto" : "flex-1")}>
            <span className="truncate text-[13px] font-bold text-foreground">{title}</span>
            {!verifyLine && openBadge}
          </h3>
        )}
        {side && (
          <FoldTitle tone={tone?.text} open={open} onToggle={onToggle} title={title} className={editing && "flex-auto"}>
            {!verifyLine && openBadge}
          </FoldTitle>
        )}
        {!narrow && (
          <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-right">
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", !open && "-rotate-90")} />
            {Icon && <Icon className={cn("h-4 w-4 shrink-0", tone?.text)} strokeWidth={1.9} />}
            <h2 className="truncate text-[16px] font-semibold text-foreground">{title}</h2>
            {openBadge}
          </button>
        )}

        {actions}

        {editable && open && (
          <div className="ms-auto flex shrink-0 items-center gap-1">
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
              <>
              {!narrow && verifyButton}
              <button
                type="button"
                onClick={startEdit}
                aria-label={`עריכת ${title}`}
                title="עריכה"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card/70 hover:text-primary"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              </>
            )}
          </div>
        )}
        {/* בטור הצר האימות בשורה משלו — כדי שלא יכסה את הכותרת, והעיפרון נשאר תמיד באותו מקום. */}
        {verifyLine && <div className="flex basis-full flex-wrap items-center gap-2">{verifyButton}{openBadge}</div>}
      </div>

      {!open && side && !hidePreview && <FoldPreview items={[...preview, ...extraPreview]} empty={emptyPreview} />}

      {!open && !side && !hidePreview && (preview.length > 0 || (group.title === "תוכן ההרצאה" && valuesCount > 0)) && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] leading-tight",
            "border-t border-border/50 px-4 py-2"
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
        </div>
      )}

      {open && (
        <div
          className={cn(
            "grid gap-x-6 gap-y-2 [overflow-wrap:anywhere]",
            (panel || side) && "grid-cols-[repeat(auto-fit,minmax(min(6.75rem,100%),1fr))] gap-x-4",
            panel ? "pb-3" : side ? "px-4 pb-3.5" : "grid-cols-[repeat(auto-fit,minmax(min(11.5rem,100%),1fr))] border-t border-border/50 px-4 py-2.5"
          )}
        >
          {fields.map((f) => (
            <ChecklistRow
              key={f.key}
              field={f}
              value={form[f.key]}
              has={isFilled(form, f.key)}
              confirmed={confirmed.includes(f.key)}
              error={errors[f.key]}
              required={!starKeys && (neededKeys ? isNeeded(f) : !f.optional && !excluded.includes(f.key))}
              star={starKeys ? starKeys.includes(f.key) : undefined}
              wide={f.type === "textarea" || ((side || panel) && f.key === "email")}
              readOnly={readOnly}
              completed={completed}
            >
              <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} invalid={!!errors[f.key]} />
              {extra?.[f.key]}
            </ChecklistRow>
          ))}
          {footer && (
            <div className="col-span-full min-w-0">
              {typeof footer === "function" ? footer({ readOnly }) : footer}
            </div>
          )}
        </div>
      )}
    </section>
  );
}