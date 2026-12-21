import { fillLines, templateOf } from "@/lib/message-templates";

// אישור השיבוץ ללקוח: מה נשלח ללקוח אחרי שיבוץ המרצה. ללקוח — המחיר המלא שסוכם, בלי שכר המרצה ובלי פרטי הקשר שלו.
const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
const fmtTime = (d) => (d && d.length > 15 ? d.slice(11, 16) : "");
export const fmtMoney = (n) => `₪${Number(n).toLocaleString("he-IL")}`;

// מחיר ללקוח כפי שיופיע בהודעה: סכום, ״ללא חיוב״, או ריק כשאין החלטת מחיר.
export function clientPriceText(opp) {
  if (opp.is_volunteer === true || opp.no_client_charge === true) return "ללא חיוב";
  return opp.quoted_amount != null ? fmtMoney(opp.quoted_amount) : "";
}

// ערכי המשתנים במייל ללקוח. ללקוח — המחיר המלא, לעולם לא התגמול למרצה ופרטי הקשר שלו.
export function clientValuesOf(opp, lecturer, account, contact) {
  return {
    "שם_איש_קשר": contact?.full_name || "",
    "ארגון": account?.account_name || "",
    "מרצה": lecturer?.full_name || "",
    "נושא": opp.requested_topic || "",
    "תאריך": fmtDate(opp.confirmed_datetime || opp.requested_date),
    "שעה": fmtTime(opp.confirmed_datetime) || opp.requested_time || "",
    "מיקום": opp.lecture_format === "virtual" ? "וירטואלי" : opp.confirmed_location || opp.requested_location || "",
    "מחיר": clientPriceText(opp),
  };
}

// המייל ללקוח לפי התבנית השמורה (או ברירת המחדל). ניר רואה אותו ויכול לערוך לפני השליחה.
export function clientConfirmationOf(opp, lecturer, account, contact, template = null) {
  const tpl = templateOf("client_confirmation_email", template);
  const values = clientValuesOf(opp, lecturer, account, contact);
  return {
    to: contact?.email || account?.email || "",
    subject: fillLines(tpl.subject, values),
    body: fillLines(tpl.body, values),
  };
}
