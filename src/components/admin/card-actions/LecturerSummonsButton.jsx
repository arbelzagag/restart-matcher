import { Send, MessageCircle, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { openWhatsApp, openEmail } from "@/lib/summons";

// הודעת זימון מובנית מפרטי ההרצאה.
function buildMessage(opportunity, lecturer) {
  const date = opportunity.date || "טרם נקבע";
  const time = opportunity.time || "—";
  return `שלום ${lecturer.name},
יש לי פנייה להרצאה בנושא "${opportunity.topic || "—"}" ב-${opportunity.org || "—"}.
תאריך: ${date}, שעה: ${time}.
האם זמין/ה?`;
}

// כפתור "זימון" עם תפריט ערוצים: WhatsApp, אימייל.
// WhatsApp פותח wa.me עם הודעה מוכנה; אימייל פותח תיבת דואר.
// onChannelUsed — אופציונלי, מתעד את הערוץ שנבחר: (channel, sendStatus) => void.
export function LecturerSummonsButton({ opportunity, lecturer, onChannelUsed }) {
  const msg = buildMessage(opportunity, lecturer);

  const handleWhatsApp = () => {
    const result = openWhatsApp(lecturer, msg);
    if (!result.ok) {
      toast.error(result.reason === "missing_phone" ? "חסר מספר טלפון למרצה" : "פתיחת WhatsApp נכשלה");
      onChannelUsed?.("whatsapp", "failed");
      return;
    }
    onChannelUsed?.("whatsapp", "opened");
  };

  const handleEmail = () => {
    const subject = `בקשת זמינות — הרצאה ב-${opportunity.org || ""}`;
    const result = openEmail([lecturer], subject, msg);
    if (!result.ok) {
      toast.error(result.reason === "missing_email" ? "חסר אימייל למרצה" : "פתיחת דואר נכשלה");
      onChannelUsed?.("email", "failed");
      return;
    }
    onChannelUsed?.("email", "sent");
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
        <DropdownMenuItem onClick={handleWhatsApp}>
          <MessageCircle className="ml-2 h-4 w-4" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleEmail}>
          <Mail className="ml-2 h-4 w-4" /> אימייל
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LecturerSummonsButton;