import { Send, MessageCircle, Mail, Smartphone } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// הודעת זימון מובנית מפרטי ההרצאה.
function buildMessage(opportunity, lecturer) {
  const date = opportunity.date || "טרם נקבע";
  const time = opportunity.time || "—";
  return `שלום ${lecturer.name},
יש לי פנייה להרצאה בנושא "${opportunity.topic || "—"}" ב-${opportunity.org || "—"}.
תאריך: ${date}, שעה: ${time}.
האם זמין/ה?`;
}

// מנרמל מספר טלפון ישראלי לפורמט בינלאומי (wa.me).
function normalizePhone(phone) {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "972" + digits.slice(1);
  return digits;
}

// כפתור "זימון" עם תפריט ערוצים: WhatsApp, אימייל, אפליקציה.
// WhatsApp ואימייל פועלים בצד הלקוח (פותחים את האפליקציה/תיבת הדואר).
// שליחה באפליקציה תתאפשר לאחר מיזוג הסניף (דורש פונקציית שרת).
export function LecturerSummonsButton({ opportunity, lecturer }) {
  const handleWhatsApp = () => {
    const phone = normalizePhone(lecturer.phone);
    if (!phone) {
      toast.error("חסר מספר טלפון למרצה");
      return;
    }
    const msg = encodeURIComponent(buildMessage(opportunity, lecturer));
    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  };

  const handleEmail = () => {
    if (!lecturer.email) {
      toast.error("חסר אימייל למרצה");
      return;
    }
    const subject = encodeURIComponent(`בקשת זמינות — הרצאה ב-${opportunity.org || ""}`);
    const body = encodeURIComponent(buildMessage(opportunity, lecturer));
    window.open(`mailto:${lecturer.email}?subject=${subject}&body=${body}`);
  };

  const handleApp = () => {
    toast("שליחה באפליקציה תהיה זמינה לאחר מיזוג הסניף לענף הראשי");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 px-2.5 py-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
        >
          <Send className="h-3.5 w-3.5" />
          זימון
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={handleWhatsApp}>
          <MessageCircle className="ml-2 h-4 w-4" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleEmail}>
          <Mail className="ml-2 h-4 w-4" /> אימייל
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleApp}>
          <Smartphone className="ml-2 h-4 w-4" /> באפליקציה
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LecturerSummonsButton;