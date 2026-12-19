// אישור השיבוץ ללקוח: מה נשלח ללקוח אחרי שיבוץ המרצה. ללקוח — המחיר המלא שסוכם, בלי שכר המרצה ובלי פרטי הקשר שלו.
const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
const fmtTime = (d) => (d && d.length > 15 ? d.slice(11, 16) : "");
export const fmtMoney = (n) => `₪${Number(n).toLocaleString("he-IL")}`;

// מחיר ללקוח כפי שיופיע בהודעה: סכום, ״ללא חיוב״, או ריק כשאין החלטת מחיר.
export function clientPriceText(opp) {
  if (opp.is_volunteer === true || opp.no_client_charge === true) return "ללא חיוב";
  return opp.quoted_amount != null ? fmtMoney(opp.quoted_amount) : "";
}

export function clientConfirmationOf(opp, lecturer, account, contact) {
  const date = fmtDate(opp.confirmed_datetime || opp.requested_date);
  const time = fmtTime(opp.confirmed_datetime) || opp.requested_time || "";
  const location = opp.lecture_format === "virtual" ? "וירטואלי" : opp.confirmed_location || opp.requested_location || "";
  const price = clientPriceText(opp);
  const greet = contact?.full_name ? `שלום ${contact.full_name},` : "שלום,";
  return {
    to: contact?.email || account?.email || "",
    subject: `ההרצאה שלכם שובצה ותואמה${date ? ` · ${date}` : ""}`,
    body: [
      greet,
      `שמחים לעדכן שההרצאה${account?.account_name ? ` עבור ${account.account_name}` : ""} שובצה ותואמה`,
      `המרצה: ${lecturer?.full_name || ""}`,
      opp.requested_topic && `נושא: ${opp.requested_topic}`,
      date && `מועד: ${date}${time ? ` בשעה ${time}` : ""}`,
      location && `מיקום: ${location}`,
      price && `מחיר: ${price}`,
      "נשמח לעמוד לשירותכם בכל שאלה",
      "צוות RESTART",
    ].filter(Boolean).join("\n"),
  };
}
