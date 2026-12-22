import { Building2, Check, Plus, User } from "lucide-react";

// תפריט חיפוש לשדה הלקוח (שם הארגון, או שם הפונה בלקוח פרטי): בחירת לקוח קיים, או הוספה כלקוח חדש.
// selectedId — הלקוח שנבחר; הקלדה בשדה מבטלת את הבחירה.
export default function ClientMatchHint({ query, matches, selectedId, onSelect, onCreateNew }) {
  const q = query.trim();
  if (q.length < 2) return null;
  if (selectedId && selectedId !== "new") {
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
      {matches.length === 0 && <p className="px-3 py-2 text-[13px] text-muted-foreground">לא נמצא לקוח בשם הזה</p>}
      {matches.map((a) => (
        <button key={a.id} type="button" onClick={() => onSelect(a)} className="flex w-full items-center gap-2 px-3 py-2 text-right text-[14px] hover:bg-accent">
          {a.customer_type === "individual" ? <User className="h-4 w-4 text-muted-foreground" /> : <Building2 className="h-4 w-4 text-muted-foreground" />}
          {a.account_name}
        </button>
      ))}
      <button type="button" onClick={onCreateNew} className="flex w-full items-center gap-2 border-t border-border px-3 py-2 text-right text-[14px] font-semibold text-primary hover:bg-accent">
        <Plus className="h-4 w-4" /> הוספת ״{q}״ כלקוח חדש
      </button>
    </div>
  );
}