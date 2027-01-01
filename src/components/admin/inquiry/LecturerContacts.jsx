import { useState } from "react";
import { Bell, Check, Loader2, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { normalizePhone } from "@/lib/summons";
import { availabilityWaText, openAvailabilityWhatsApp } from "@/lib/availability-whatsapp";
import { adminNudgeLecturer } from "@/lib/inquiry-fns";
import { actionErrorText } from "@/lib/action-error";

const I = "h-4 w-4";

function IconLink({ href, label, off, external, onClick, children }) {
  if (off) return <span role="img" aria-label={off} title={off} aria-disabled="true" className="contact-icon">{children}</span>;
  return (
    <a href={href} onClick={onClick} title={label} aria-label={label} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="contact-icon">
      {children}
    </a>
  );
}

// קשר עם המרצה — אותם ארבעה אייקונים בכל שורה ובאותו סדר: וואטסאפ · אימייל · חיוג · פעמון.
// כולם פותחים אפליקציה בלבד ולא משנים שום סטטוס. בבקשה שממתינה — וואטסאפ נפתח עם הודעה מוכנה לעריכה.
// הפעמון שואל איך לשלוח את התזכורת, ופעיל רק כשיש בקשה שממתינה לתשובה.
// reminder=false — בלי פעמון (מרצה שכבר שובץ).
export default function LecturerContacts({ lecturer, pending, details, opportunityId, reminder = true }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const digits = normalizePhone(lecturer.phone);
  const noPhone = digits ? null : "אין מספר טלפון למרצה";
  const noMail = lecturer.email ? null : "אין כתובת אימייל למרצה";
  const mailReminder = `mailto:${lecturer.email}?subject=${encodeURIComponent("תזכורת: בקשת זמינות להרצאה")}&body=${encodeURIComponent(availabilityWaText(lecturer.name, details))}`;

  const nudge = async () => {
    setBusy(true);
    const res = await adminNudgeLecturer({ data: { id: opportunityId, lecturerId: lecturer.id } })
      .catch((err) => ({ ok: false, errors: { _form: actionErrorText(err) } }))
      .finally(() => setBusy(false));
    if (!res?.ok) return toast.error("התזכורת לא נשלחה", { description: Object.values(res?.errors || {})[0] });
    setSent(true);
    toast.success(`התזכורת נשלחה ל${res.name}`, { description: "ההודעה מופיעה באזור המרצים" });
  };

  return (
    <span className="flex items-center">
      {pending && digits ? (
        <button type="button" onClick={() => openAvailabilityWhatsApp(lecturer, details)} title={`הודעה מוכנה בוואטסאפ ל${lecturer.name}`} aria-label={`הודעה מוכנה בוואטסאפ ל${lecturer.name}`} className="contact-icon">
          <WhatsAppIcon size={16} />
        </button>
      ) : (
        <IconLink href={`https://wa.me/${digits}`} label={`וואטסאפ ל${lecturer.name}`} off={noPhone} external><WhatsAppIcon size={16} /></IconLink>
      )}
      <IconLink href={`mailto:${lecturer.email}`} label={`אימייל ל${lecturer.name}`} off={noMail}><Mail className={I} strokeWidth={1.8} /></IconLink>
      <IconLink href={`tel:+${digits}`} label={`חיוג ל${lecturer.name}`} off={noPhone}><Phone className={I} strokeWidth={1.8} /></IconLink>
      {reminder && <DropdownMenu dir="rtl" modal={false}>
        <DropdownMenuTrigger asChild>
          <button type="button" disabled={!pending || busy} title={pending ? `תזכורת ל${lecturer.name}` : "אין בקשה שממתינה לתשובה"} aria-label={pending ? `תזכורת ל${lecturer.name}` : "אין בקשה שממתינה לתשובה"} className="contact-icon">
            {busy ? <Loader2 className={`${I} animate-spin`} /> : sent ? <Check className={`${I} text-signal-ok`} strokeWidth={2.4} /> : <Bell className={I} strokeWidth={1.8} />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-[12.5px] font-semibold text-muted-foreground">תזכורת ל{lecturer.name} — איך לשלוח?</DropdownMenuLabel>
          <DropdownMenuItem disabled={!lecturer.user_id || sent} onSelect={nudge} className="gap-2.5 text-[13.5px]">
            <Bell className={I} strokeWidth={1.8} /> {sent ? "נשלחה באפליקציה" : lecturer.user_id ? "באפליקציה" : "באפליקציה · אין משתמש"}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!!noMail} onSelect={() => window.open(mailReminder, "_self")} className="gap-2.5 text-[13.5px]">
            <Mail className={I} strokeWidth={1.8} /> באימייל
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!!noPhone} onSelect={() => openAvailabilityWhatsApp(lecturer, details)} className="gap-2.5 text-[13.5px]">
            <WhatsAppIcon size={16} /> בוואטסאפ
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>}
    </span>
  );
}
