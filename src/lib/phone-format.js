// מציג מספר טלפון ישראלי בפורמט קריא: 054-123-4567 / 03-123-4567. מספר אחר מוחזר כמו שהוא.
export function formatIlPhone(phone) {
  let d = (phone || "").replace(/\D/g, "");
  if (d.startsWith("972")) d = "0" + d.slice(3).replace(/^0/, "");
  if (/^05\d{8}$/.test(d) || /^07\d{8}$/.test(d)) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  if (/^0\d{8}$/.test(d)) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
  return phone || "";
}