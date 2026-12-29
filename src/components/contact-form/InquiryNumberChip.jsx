import { useState } from "react";
import { Check, Copy } from "lucide-react";

// העתקה ללוח. הטופס מוטמע לרוב ב-iframe באתר, ושם הדפדפן חוסם את navigator.clipboard בלי הרשאה מפורשת,
// ולכן יש גיבוי בדרך הישנה (execCommand), שעובדת גם בתוך iframe כשהמשתמש לוחץ.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // ממשיכים לגיבוי
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  } catch {
    return false;
  }
}

// מספר הפנייה במסך התודה של הטופס: תגית קטנה עם כפתור העתקה. המשוב מוצג בשורה מתחת (בלי toast — הטופס מוטמע).
export default function InquiryNumberChip({ number }) {
  const [state, setState] = useState(null); // null | "copied" | "failed"

  async function copy() {
    const ok = await copyText(String(number));
    setState(ok ? "copied" : "failed");
    setTimeout(() => setState(null), 1800);
  }

  return (
    <div className="mt-5 flex flex-col items-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 py-1 pe-1 ps-4">
        <span className="text-[14px] text-muted-foreground">מספר הפנייה</span>
        <span className="text-[17px] font-bold tabular-nums text-foreground" dir="ltr">{number}</span>
        <button
          type="button"
          onClick={copy}
          title="העתקת מספר הפנייה"
          aria-label="העתקת מספר הפנייה"
          className="flex h-8 w-8 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent"
        >
          {state === "copied" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4 opacity-70" />}
        </button>
      </div>
      <p className="mt-1.5 h-4 text-[13px] text-primary" aria-live="polite">
        {state === "copied" ? "הועתק" : state === "failed" ? "ההעתקה נכשלה" : ""}
      </p>
    </div>
  );
}
