import { useState } from "react";
import { MessageCircle, ExternalLink } from "lucide-react";
import { normalizePhone } from "@/lib/summons";
import { DEFAULT_WA_ASSIGN, DEFAULT_WA_DIRECT, fillTemplate } from "@/lib/assignment-template";
import { withOrigin } from "./LecturerInviteEmail";

// הודעת WhatsApp מוכנה למרצה — נפתחת בשיחה, והשליחה עצמה נעשית מתוך WhatsApp.
// template — הנוסח השמור במסך ״הגדרות״. שינוי כאן חל רק על ההודעה הזו.
// direct — שיבוץ ישיר: נוסח ״כפי שסיכמנו בשיחה״ (הנוסח השמור בהגדרות הוא לשיבוץ רגיל).
export default function LecturerWhatsAppCard({ lecturer, values, template, direct = false }) {
  const [text, setText] = useState(() => fillTemplate(direct ? DEFAULT_WA_DIRECT : template || DEFAULT_WA_ASSIGN, withOrigin(values)));
  const phone = normalizePhone(lecturer.phone);
  const open = () => window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank");

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
        <MessageCircle className="h-4 w-4 text-primary" /> WhatsApp למרצה
        <span className="mr-auto text-[12px] font-medium text-muted-foreground">{lecturer.phone || "אין מספר טלפון"}</span>
      </div>
      {phone ? (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000}
            className="mt-2 w-full resize-none rounded-lg border border-border bg-background/60 px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />
          <button type="button" onClick={open} disabled={!text.trim()} className="btn-secondary mt-2 h-9 w-full text-[14px]">
            <ExternalLink className="h-4 w-4" /> פתיחת שיחה ב-WhatsApp
          </button>
        </>
      ) : (
        <p className="mt-1 pr-6 text-[13px] text-muted-foreground">אין למרצה מספר טלפון — אפשר להוסיף אותו בכרטיס המרצה</p>
      )}
    </div>
  );
}