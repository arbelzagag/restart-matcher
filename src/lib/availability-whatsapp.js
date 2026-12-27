import { normalizePhone } from "@/lib/summons";
import { requestLink } from "@/lib/whatsapp-template";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// העיר מתוך כתובת מלאה ("רחוב 5, תל אביב, ישראל" → "תל אביב").
const cityOf = (location) => {
  const parts = String(location || "").split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && parts[parts.length - 1] === "ישראל") parts.pop();
  return parts[parts.length - 1] || "";
};

// הודעת תזכורת למרצה שבקשת הזמינות מחכה לו באזור המרצים — רק פרטים שקיימים בפנייה, וקישור ישיר לבקשה.
export function availabilityWaText(lecturerName, { date, time, format, location } = {}, link = "") {
  const first = String(lecturerName || "").trim().split(/\s+/)[0] || "";
  const city = cityOf(location);
  const when = [date && ` ב־${fmtDate(date)}`, time && ` בשעה ${time}`].filter(Boolean).join("");
  const where = format === "virtual" ? ", בזום" : city ? `, ב${city}` : "";
  return `היי${first ? ` ${first}` : ""}, כאן ניר מ־Restart. מחכה לך באזור המרצים בקשת זמינות להרצאה${when}${where}.${link ? `\nלתשובה: ${link}` : ""}`;
}

// פתיחת וואטסאפ עם ההודעה — לא משנה את סטטוס הבקשה.
export function openAvailabilityWhatsApp(lecturer, details) {
  const phone = normalizePhone(lecturer.phone);
  if (!phone) return;
  const link = requestLink(window.location.origin, details?.checkId);
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(availabilityWaText(lecturer.name, details, link))}`, "_blank");
}