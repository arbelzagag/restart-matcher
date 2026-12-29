import { useState } from "react";
import { normalizePhone } from "@/lib/summons";
import { DEFAULT_WA_ASSIGN, DEFAULT_WA_DIRECT, fillTemplate } from "@/lib/assignment-template";
import ChannelRow, { SendButton } from "./ChannelRow";

// הודעת WhatsApp מוכנה למרצה — נפתחת בשיחה, והשליחה עצמה נעשית מתוך WhatsApp.
// direct — שיבוץ ישיר: נוסח ״כפי שסיכמנו בשיחה״.
export default function LecturerWhatsAppCard({ lecturer, values, direct = false }) {
  const [text, setText] = useState(() => fillTemplate(direct ? DEFAULT_WA_DIRECT : DEFAULT_WA_ASSIGN, values));
  const phone = normalizePhone(lecturer.phone);
  const open = () => window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank");
  if (!phone) return <ChannelRow title="וואטסאפ" detail="אין מספר טלפון — אפשר להוסיף בכרטיס המרצה" status={<span className="text-[12px] text-muted-foreground">לא זמין</span>} />;
  return (
    <ChannelRow
      title="וואטסאפ"
      detail="למרצה, הודעה מוכנה"
      preview={<p className="whitespace-pre-line">{text}</p>}
      edit={<textarea aria-label="נוסח הודעת הוואטסאפ" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000}
        className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />}
      action={<SendButton onClick={open} disabled={!text.trim()}>פתיחה</SendButton>}
    />
  );
}
