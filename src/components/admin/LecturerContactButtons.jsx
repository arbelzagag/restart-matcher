import { Phone, Plus } from "lucide-react";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { normalizePhone } from "@/lib/summons";

// כפתורי פנייה מהירה למרצה — וואטסאפ וחיוג, בסגנון שקט.
// labeled — כפתורים עם טקסט ומסגרת (עמוד המרצה); אחרת אייקונים חשופים בלי מסגרת (רשימות וכרטיסים).
// lecturerId — כשאין מספר: במקום אייקונים אפורים, ״הוספת טלפון״ שפותח את כרטיס המרצה.
export default function LecturerContactButtons({ phone, name, labeled = false, lecturerId }) {
  const digits = normalizePhone(phone);
  if (!digits && lecturerId && !labeled) {
    return (
      <LecturerLink lecturerId={lecturerId} title={`אין מספר טלפון ל${name} — להוספה בכרטיס המרצה`} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> הוספת טלפון
      </LecturerLink>
    );
  }
  const base = labeled
    ? "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-border bg-card px-4 text-[14px] font-semibold text-muted-foreground transition-colors"
    : "contact-icon";
  const items = [
    { key: "wa", label: "וואטסאפ", href: `https://wa.me/${digits}`, icon: <WhatsAppIcon />, hover: labeled ? "hover:border-[#25D366]/50 hover:bg-[#25D366]/5 hover:text-[#1a9e4b]" : "", external: true },
    { key: "tel", label: "חיוג", href: `tel:+${digits}`, icon: <Phone className="h-[17px] w-[17px]" strokeWidth={1.8} />, hover: labeled ? "hover:border-primary/40 hover:bg-accent hover:text-primary" : "" },
  ];

  return (
    <div className={labeled ? "flex items-center gap-2" : "flex items-center gap-0.5"}>
      {items.map((it) =>
        digits ? (
          <a key={it.key} href={it.href} title={`${it.label} ל${name}`} aria-label={`${it.label} ל${name}`}
            {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${base} ${it.hover}`}>
            {it.icon}
            {labeled && it.label}
          </a>
        ) : (
          <span key={it.key} title="אין מספר טלפון למרצה" aria-disabled="true" className={labeled ? `${base} cursor-not-allowed opacity-40` : base}>
            {it.icon}
            {labeled && it.label}
          </span>
        )
      )}
    </div>
  );
}

export function WhatsAppIcon({ size = 17 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.170-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.490.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43 2.52 0 4.89.98 6.670 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.45A11.27 11.27 0 0 0 12.05.72C5.8.72.72 5.8.72 12.05c0 2 .52 3.95 1.52 5.66L.62 23.28l5.7-1.5a11.3 11.3 0 0 0 5.73 1.46h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01z" />
    </svg>
  );
}