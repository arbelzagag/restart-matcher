import { Check, Loader2 } from "lucide-react";

export function SectionCard({ title, description, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>
      {title && <h2 className="text-right text-[17px] font-semibold text-foreground">{title}</h2>}
      {description && (
        <p className="mt-1.5 text-right text-sm leading-6 text-muted-foreground">{description}</p>
      )}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export function SaveBar({ onSave, saving, saved, disabled, note }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onSave}
        disabled={saving || disabled}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        {saving ? "שומר…" : "שמירת שינויים"}
      </button>
      {saved && !saving && (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
          <Check className="h-4 w-4" /> נשמר
        </span>
      )}
      {note && <span className="text-[13px] text-muted-foreground">{note}</span>}
    </div>
  );
}