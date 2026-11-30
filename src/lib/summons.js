// עזרי שליחת זימונים — ערוץ מייל / וואטסאפ, פתיחת האפליקציה עם הודעה מוכנה.
// מנרמל מספר טלפון, מחליף שם מרצה בנוסח, ופותח את הערוץ המתאים בצד הלקוח.

import { optionsOf } from "@/lib/enum-labels";

// נירמול מספר טלפון ישראלי לפורמט בינלאומי (wa.me).
export function normalizePhone(phone) {
  let digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "972" + digits.slice(1);
  if (digits.startsWith("9720")) digits = "972" + digits.slice(4);
  return digits;
}

// החלפת {{שם_מרצה}} בשם המרצה בפועל.
export function personalizeMessage(template, lecturerName) {
  return (template || "").replace(/\{\{שם_מרצה\}\}/g, lecturerName || "");
}

// פתיחת WhatsApp עם מספר המרצה והודעה מוכנה.
// מחזיר { ok, reason } — ok=false כשחסר מספר.
export function openWhatsApp(lecturer, message) {
  const phone = normalizePhone(lecturer.phone);
  if (!phone) return { ok: false, reason: "missing_phone" };
  const personal = personalizeMessage(message, lecturer.name);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(personal)}`;
  window.open(url, "_blank");
  return { ok: true };
}

// פתיחת תיבת דואר עם הנמענים וההודעה (mailto).
// recipients — מערך אובייקטי מרצה עם email.
// מחזיר { ok, reason } — ok=false כשאין אף כתובת תקינה.
export function openEmail(recipients, subject, message) {
  const valid = recipients.filter((l) => l.email);
  if (valid.length === 0) return { ok: false, reason: "missing_email" };
  const to = valid.map((l) => l.email).join(",");
  const url = `mailto:${to}?subject=${encodeURIComponent(subject || "")}&body=${encodeURIComponent(message)}`;
  window.open(url, "_self");
  return { ok: true };
}

// פתיחת WhatsApp לכל הנמענים בזה אחר זה (עם השהייה קצרה כדי לא לחסום פופאפים).
// onEach מקבל תוצאה לכל מרצה: (lecturer, result).
export async function openWhatsAppBulk(lecturers, message, onEach) {
  for (const l of lecturers) {
    const result = openWhatsApp(l, message);
    onEach?.(l, result);
    // השהייה קצרה בין פתיחות כדי לאפשר לדפדפן לפתוח כל חלון.
    await new Promise((r) => setTimeout(r, 350));
  }
}

// תווית ערוץ לתצוגה.
export const CHANNEL_LABELS = Object.fromEntries(optionsOf("delivery_channel").map((o) => [o.value, o.label]));

// תווית סטטוס שליחה לתצוגה בכרטיס.
export const SEND_STATUS_LABELS = Object.fromEntries(optionsOf("delivery_status").map((o) => [o.value, o.label]));