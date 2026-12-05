import { MessageCircle } from "lucide-react";
import { normalizePhone } from "@/lib/summons";
import { openAvailabilityWhatsApp } from "@/lib/availability-whatsapp";

// כפתור משני קטן: פותח וואטסאפ עם הודעה מוכנה לעריכה. לא מסמן שנשלח.
export default function InviteWhatsAppButton({ lecturer, details }) {
  const hasPhone = !!normalizePhone(lecturer.phone);
  return (
    <button
      type="button"
      onClick={() => openAvailabilityWhatsApp(lecturer, details)}
      disabled={!hasPhone}
      title={hasPhone ? "פתיחת הודעה מוכנה בוואטסאפ" : "אין מספר טלפון למרצה"}
      className="flex h-8 items-center gap-1.5 rounded-full border border-primary/40 bg-card px-3 text-[12px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-40"
    >
      <MessageCircle className="h-3.5 w-3.5" /> פתח WhatsApp
    </button>
  );
}