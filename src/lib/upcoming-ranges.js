// גבולות תאריכים לפי אזור הזמן Asia/Jerusalem. השבוע מתחיל ביום ראשון.
function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function todayInJerusalem() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
}

// מחלק את ההרצאות לקבוצות לפי הטווח: "week" (השבוע + שבוע הבא) או "month" (30 הימים הקרובים).
export function groupUpcoming(lectures, range) {
  const today = todayInJerusalem();
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const thisWeekEnd = addDays(today, 6 - weekday);
  const nextWeekEnd = addDays(thisWeekEnd, 7);
  const monthEnd = addDays(today, 30);

  const sorted = lectures
    .filter((l) => l.date)
    .map((l) => ({ ...l, day: l.date.slice(0, 10) }))
    .filter((l) => l.day >= today)
    .sort((a, b) => `${a.day}${a.time || ""}`.localeCompare(`${b.day}${b.time || ""}`));

  const groups = [
    { key: "this", title: "השבוע הזה", items: sorted.filter((l) => l.day <= thisWeekEnd) },
    { key: "next", title: "שבוע הבא", items: sorted.filter((l) => l.day > thisWeekEnd && l.day <= nextWeekEnd) },
  ];
  if (range === "month") {
    groups.push({ key: "later", title: "בהמשך החודש", items: sorted.filter((l) => l.day > nextWeekEnd && l.day <= monthEnd) });
  }
  return groups;
}