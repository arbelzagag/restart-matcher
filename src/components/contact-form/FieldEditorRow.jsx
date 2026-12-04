import { ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { FIELD_TYPES, MAPS_TO } from "@/lib/contact-form-defaults";

const INPUT = "h-10 w-full rounded-lg border border-border bg-card px-3 text-[14px] focus:border-primary focus:outline-none";
const ICON_BTN = "flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30";

export default function FieldEditorRow({ field, index, total, onChange, onMove, onRemove }) {
  const set = (k, v) => onChange({ ...field, [k]: v });
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-accent-foreground">{index + 1}</span>
        <input value={field.label} onChange={(e) => set("label", e.target.value)} placeholder="שם השדה" className={`${INPUT} font-semibold`} />
        <button type="button" className={ICON_BTN} disabled={index === 0} onClick={() => onMove(-1)} title="למעלה"><ArrowUp className="h-4 w-4" /></button>
        <button type="button" className={ICON_BTN} disabled={index === total - 1} onClick={() => onMove(1)} title="למטה"><ArrowDown className="h-4 w-4" /></button>
        <button type="button" className={`${ICON_BTN} hover:!bg-destructive/10 hover:!text-destructive`} onClick={onRemove} title="מחיקה"><Trash2 className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <select value={field.type} onChange={(e) => set("type", e.target.value)} className={INPUT}>
          {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        {field.type === "lecturer" || field.type === "values" ? (
          <div className="flex h-10 items-center rounded-lg border border-border bg-card px-3 text-[13px] text-muted-foreground">
            {field.type === "lecturer" ? 'נכנס כ"מרצה מבוקש" בפנייה' : "נכנס כנושאי הפנייה"}
          </div>
        ) : (
          <select value={field.maps_to || ""} onChange={(e) => set("maps_to", e.target.value)} className={INPUT} title="לאן הערך נכנס בפנייה">
            {MAPS_TO.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        )}
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-[14px] font-semibold">
          <input type="checkbox" checked={field.required} onChange={(e) => set("required", e.target.checked)} className="h-4 w-4 accent-primary" />
          שדה חובה
        </label>
      </div>
      {(field.type === "select" || field.type === "radio") && (
        <input
          value={(field.options || []).join(", ")}
          onChange={(e) => set("options", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
          placeholder="אפשרויות, מופרדות בפסיק"
          className={`${INPUT} mt-3`}
        />
      )}
    </div>
  );
}