import { Phone } from "lucide-react";
import { normalizePhone } from "@/lib/summons";

// כפתורי פנייה מהירה למרצה — וואטסאפ (פותח צ'אט עם המספר) וחיוג ישיר. ללא מספר — הכפתורים מושבתים.
export default function LecturerContactButtons({ phone, name }) {
  const digits = normalizePhone(phone);
  const base = "inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors";
  if (!digits) {
    return (
      <div className="flex flex-col gap-2" title="אין מספר טלפון למרצה">
        <span className={`${base} cursor-not-allowed border-border text-muted-foreground opacity-50`}><WhatsAppIcon /></span>
        <span className={`${base} cursor-not-allowed border-border text-muted-foreground opacity-50`}><Phone className="h-[18px] w-[18px]" /></span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" title={`וואטסאפ ל${name}`} aria-label={`וואטסאפ ל${name}`}
        className={`${base} border-[#25D366] bg-[#25D366] text-white hover:bg-[#1ebe5a]`}>
        <WhatsAppIcon />
      </a>
      <a href={`tel:+${digits}`} title={`חיוג ל${name}`} aria-label={`חיוג ל${name}`}
        className={`${base} border-primary bg-card text-primary hover:bg-accent`}>
        <Phone className="h-[18px] w-[18px]" />
      </a>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.45A11.27 11.27 0 0 0 12.05.72C5.8.72.72 5.8.72 12.05c0 2 .52 3.95 1.52 5.66L.62 23.28l5.7-1.5a11.3 11.3 0 0 0 5.73 1.46h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01z" />
    </svg>
  );
}