import { Mail, Phone } from "lucide-react";
import { normalizePhone } from "@/lib/summons";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";

const BTN =
  "grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary";

// פעולות פנייה ללקוח — וואטסאפ, חיוג ואימייל מפרטי איש הקשר הקיימים. קישורים בלבד, בלי שמירה.
export default function CustomerContactActions({ name, phone, email }) {
  const digits = normalizePhone(phone);
  const to = name ? `ל${name}` : "ללקוח";
  const items = [
    digits && { key: "wa", label: `וואטסאפ ${to}`, href: `https://wa.me/${digits}`, icon: <WhatsAppIcon />, external: true },
    digits && { key: "tel", label: `חיוג ${to}`, href: `tel:+${digits}`, icon: <Phone className="h-[15px] w-[15px]" strokeWidth={1.9} /> },
    email && { key: "mail", label: `אימייל ${to}`, href: `mailto:${email}`, icon: <Mail className="h-[15px] w-[15px]" strokeWidth={1.9} /> },
  ].filter(Boolean);
  if (!items.length) return null;

  return (
    <div className="flex shrink-0 items-center gap-1">
      {items.map((it) => (
        <a
          key={it.key}
          href={it.href}
          title={it.label}
          aria-label={it.label}
          {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={BTN}
        >
          {it.icon}
        </a>
      ))}
    </div>
  );
}