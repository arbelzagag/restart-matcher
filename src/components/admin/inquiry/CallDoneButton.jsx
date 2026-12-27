import { CheckCircle2, Loader2 } from "lucide-react";

// ממתינה לשיחה: סימון שהשיחה התקיימה, בעמודת ניהול הטיפול מתחת ל״ביטול הפנייה״.
export default function CallDoneButton({ onClick, busy }) {
  return (
    <div className="space-y-1.5 rounded-xl border border-primary/25 bg-card p-3">
      <p className="text-[12.5px] text-muted-foreground">אחרי השיחה עם הלקוח מסמנים כאן. זה פותח את שליחת בקשות הזמינות.</p>
      <button type="button" onClick={onClick} disabled={!!busy} className="btn-primary h-10 w-full text-[14px]">
        {busy === "call_done" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        השיחה התקיימה
      </button>
    </div>
  );
}
