// קובץ זימון יומן תקני (iCalendar) — שעון ישראל, ברירת מחדל 90 דקות.
// cancel — ביטול של זימון שכבר נשלח: אותו מזהה (uid), ותוכנות היומן מסירות את האירוע.
const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (date, time) => `${date.replace(/-/g, "")}T${(time || "09:00").replace(":", "")}00`;

function addMinutes(date, time, mins) {
  const [h, m] = (time || "09:00").split(":").map(Number);
  const d = new Date(Date.UTC(...date.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)), h, m + mins));
  return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16) };
}

export function buildIcs({ uid, date, time, title, description, location, cancel = false }) {
  const end = addMinutes(date, time, 90);
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RESTART//Matcher//HE",
    cancel ? "METHOD:CANCEL" : "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}@restart-matcher`,
    `DTSTAMP:${now}`,
    ...(cancel ? ["SEQUENCE:1", "STATUS:CANCELLED"] : []),
    `DTSTART;TZID=Asia/Jerusalem:${stamp(date, time)}`,
    `DTEND;TZID=Asia/Jerusalem:${stamp(end.date, end.time)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}`,
    `LOCATION:${esc(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}