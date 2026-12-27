import { Send, MessageCircle, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { openWhatsApp, openEmail } from "@/lib/summons";
import { upsertInvitation } from "@/lib/invitationService";
import { invitationErrorText } from "@/lib/invitation-errors";

// הודעת זימון מובנית מפרטי ההרצאה.
function buildMessage(opportunity, lecturer) {
  const date = opportunity.date || "טרם נקבע";
  const time = opportunity.time || "—";
  return `שלום ${lecturer.name},
יש לי פנייה להרצאה${opportunity.topic ? ` בנושא "${opportunity.topic}"` : ""} ב-${opportunity.org || "—"}
תאריך: ${date}, שעה: ${time}
האם זמין/ה?`;
}

// כפתור "זימון" עם תפריט ערוצים: WhatsApp, אימייל.
// WhatsApp פותח wa.me עם הודעה מוכנה; אימייל פותח תיבת דואר.
// onChannelUsed — אופציונלי, מתעד את הערוץ שנבחר: (channel, sendStatus) => void.
export function LecturerSummonsButton({ opportunity, lecturer, onChannelUsed }) {
  const msg = buildMessage(opportunity, lecturer);

  // סדר מחייב: קודם בדיקת הזכאות והשמירה (מדיניות השרת), ורק אחריהן פתיחת הערוץ.
  const send = async (channel) => {
    try {
      await upsertInvitation(opportunity, lecturer.id, channel, "sent");
    } catch (err) {
      toast.error("בקשת הזמינות לא נשלחה", { description: invitationErrorText(err) });
      onChannelUsed?.(channel, "failed");
      return;
    }
    const result = channel === "whatsapp"
      ? openWhatsApp(lecturer, msg)
      : openEmail([lecturer], `בקשת זמינות — הרצאה ב-${opportunity.org || ""}`, msg);
    if (!result.ok) {
      toast.error(
        channel === "whatsapp"
          ? (result.reason === "missing_phone" ? "חסר מספר טלפון למרצה" : "פתיחת WhatsApp נכשלה")
          : (result.reason === "missing_email" ? "חסר אימייל למרצה" : "פתיחת דואר נכשלה")
      );
      onChannelUsed?.(channel, "failed");
      return;
    }
    onChannelUsed?.(channel, channel === "whatsapp" ? "opened" : "sent");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 px-2.5 py-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
        >
          <Send className="h-3.5 w-3.5" />
          בקשת זמינות
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={() => send("whatsapp")}>
          <MessageCircle className="ml-2 h-4 w-4" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => send("email")}>
          <Mail className="ml-2 h-4 w-4" /> אימייל
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LecturerSummonsButton;