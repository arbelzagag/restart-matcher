import { Building2, Check, Plus } from "lucide-react";

// תפריט חיפוש לשדה הארגון: בחירת לקוח קיים, או הוספה כלקוח חדש כשאין התאמה.
// sameName: לקוח קיים בדיוק באותו שם — הפנייה משויכת אליו גם בלי בחירה (InquiryWorkspace).
export default function ClientMatchHint({ query, matches, sameName = null, selectedId, onSelect, onCreateNew }) {
  const q = query.trim();
  if (q.length < 2) return null;
  const selected = matches.find((a) => a.id === selectedId);
  if (selected && selected.account_name === q) {
    return (
      <p className="mt-1.5 flex items-center gap-1 text-[12px] text-primary">
        <Check className="h-3.5 w-3.5" /> לקוח קיים נבחר
        <button type="button" onClick={() => onSelect(null)} className="mr-2 text-muted-foreground underline">ביטול</button>
      </p>
    );
  }
  if (selectedId === "new") return <p className="mt-1.5 text-[12px] text-muted-foreground">ייווצר לקוח חדש בשמירה. השלימו את פרטי איש הקשר.</p>;
  return (
    <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
      {sameName && (
        <p className="flex items-start gap-1.5 border-b border-border px-3 py-2 text-[13px] text-foreground">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span>כבר יש לקוח בשם הזה, והפנייה תשויך אליו. אם זה לקוח אחר, אפשר להוסיף לקוח חדש למטה.</span>
        </p>
      )}
      {matches.length === 0 && <p className="px-3 py-2 text-[13px] text-muted-foreground">לא נמצא לקוח בשם הזה</p>}
      {matches.map((a) => (
        <button key={a.id} type="button" onClick={() => onSelect(a)} className="flex w-full items-center gap-2 px-3 py-2 text-right text-[14px] hover:bg-accent">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          {a.account_name}
        </button>
      ))}
      <button type="button" onClick={onCreateNew} className="flex w-full items-center gap-2 border-t border-border px-3 py-2 text-right text-[14px] font-semibold text-primary hover:bg-accent">
        <Plus className="h-4 w-4" /> הוספת ״{q}״ כלקוח חדש
      </button>
    </div>
  );
}