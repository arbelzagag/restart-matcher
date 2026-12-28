import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronDown, Mail, Phone, Star, User } from "lucide-react";
import { normalizePhone } from "@/lib/summons";
import { adminListContacts } from "@/lib/contacts-fns";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// יעד מגע של 36px, עם שוליים שליליים כדי שהשורה תישאר בגובה של שאר הפרטים.
const ICON = "-mb-1.5 grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-primary";

// קשר עם הלקוח בראש הפנייה — בכל השלבים. ברירת המחדל: איש הקשר הראשי (★).
// כשיש כמה אנשי קשר — לחיצה על השם פותחת את הרשימה, והכפתורים פועלים מול מי שנבחר.
// קישורים בלבד: פתיחת וואטסאפ / חיוג / מייל לא מתעדת שיחה ולא משנה שלב.
// fallback — פרטי הפונה מהפנייה, כשאין עדיין אנשי קשר שמורים (או לפני שהרשימה נטענה).
export default function HeaderContact({ opportunityId, fallback }) {
  const list = useServerFn(adminListContacts);
  const [contacts, setContacts] = useState([]);
  const [pickedId, setPickedId] = useState(null);

  // הראשי משתנה מתוך פרטי ההזמנה — טוענים מחדש כשהפונה בפנייה משתנה.
  useEffect(() => {
    if (!opportunityId) return;
    list({ data: { opportunityId } }).then((r) => setContacts(r.contacts || [])).catch(() => setContacts([]));
  }, [opportunityId, fallback?.name, fallback?.phone, fallback?.email]); // eslint-disable-line react-hooks/exhaustive-deps

  const usable = contacts.filter((c) => c.phone || c.email);
  const current = usable.find((c) => c.id === pickedId) || usable.find((c) => c.primary) || usable[0] || (fallback?.phone || fallback?.email ? { ...fallback, primary: true } : null);
  if (!current) return null;

  const digits = normalizePhone(current.phone);
  const to = current.name ? `ל${current.name}` : "ללקוח";
  const items = [
    digits && { key: "wa", label: `וואטסאפ ${to}`, href: `https://wa.me/${digits}`, icon: <WhatsAppIcon size={17} />, external: true, cls: "hover:text-[#1a9e4b] hover:bg-[#25D366]/10" },
    digits && { key: "tel", label: `חיוג ${to}`, href: `tel:+${digits}`, icon: <Phone className="h-[17px] w-[17px]" strokeWidth={1.8} /> },
    current.email && { key: "mail", label: `אימייל ${to}`, href: `mailto:${current.email}`, icon: <Mail className="h-[17px] w-[17px]" strokeWidth={1.8} /> },
  ].filter(Boolean);

  const name = (
    <span className="inline-flex min-w-0 items-center gap-1 text-[15px] font-semibold leading-snug text-foreground">
      {current.primary && <Star className="h-3.5 w-3.5 shrink-0 fill-current text-board-pref" aria-label="איש הקשר הראשי" />}
      <span className="max-w-[160px] truncate">{current.name || "איש קשר"}</span>
    </span>
  );

  return (
    <div className="flex min-w-0 items-end gap-3">
      <div className="min-w-0">
      <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
        <User className="h-3 w-3" /> איש קשר
      </span>
      <div className="mt-0.5 flex items-center">
      {usable.length > 1 ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="בחירת איש קשר" className="inline-flex min-w-0 items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              {name}
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[200px]">
            {usable.map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => setPickedId(c.id)} className="flex items-center gap-2 text-[13px]">
                <span className="w-3.5 shrink-0">{c.id === current.id && <Check className="h-3.5 w-3.5 text-primary" />}</span>
                <span className="min-w-0 flex-1 truncate">{c.name || "איש קשר"}{c.role ? <span className="text-muted-foreground"> · {c.role}</span> : null}</span>
                {c.primary && <Star className="h-3.5 w-3.5 shrink-0 fill-current text-board-pref" aria-label="ראשי" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        name
      )}
      </div>
      </div>
      {/* האייקונים תמיד בקצה השמאלי של הכותרת, מתחת ל־⋮. */}
      <span className="flex shrink-0 items-center">
        {items.map((it) => (
          <a key={it.key} href={it.href} title={it.label} aria-label={it.label} {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={cn(ICON, it.cls)}>
            {it.icon}
          </a>
        ))}
      </span>
    </div>
  );
}