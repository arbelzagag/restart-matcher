// היומן של פנייה אחת, בגרסה מסודרת לניר: בלי רעש טכני, ועריכות רצופות של אותו אדם מאוחדות לשורה אחת.

// קטגוריות של ״עריכת פרטים״ — אפשר לאחד כמה עריכות רצופות שלהן. שלב, שיבוץ, זמינות וקשר עם הלקוח — תמיד שורה משלהן.
const MERGEABLE = new Set(["price", "schedule", "details", "client"]);
const WINDOW_MS = 10 * 60 * 1000;

const labelOf = (change) => String(change).split(":")[0].replace(/\s*עודכן$/, "").trim();
const canMerge = (a, b) => a.action === "update" && b.action === "update" && MERGEABLE.has(a.category) && MERGEABLE.has(b.category)
  && a.who === b.who && Math.abs(new Date(a.at) - new Date(b.at)) <= WINDOW_MS;

// כמה בקשות זמינות שנשלחו יחד (אותו אדם, בתוך 10 דקות) — שורה אחת עם כל השמות.
const canMergeSent = (a, b) => a.tag === "sent" && b.tag === "sent" && a.who === b.who && Math.abs(new Date(a.at) - new Date(b.at)) <= WINDOW_MS;
const sentName = (summary) => {
  const m = summary.match(/^נשלחה בקשת זמינות ל(.+)$/) || summary.match(/^נשלחה ל(.+?) בקשה חוזרת/);
  return (m ? m[1] : summary).trim();
};

// rows: מהחדש לישן, כפי שהשרת מחזיר. מחזיר שורות מוכנות להצגה.
export function compactInquiryLog(rows) {
  const out = [];
  for (const r of rows.filter((x) => !x.quiet)) {
    const last = out.at(-1);
    if (last && canMergeSent(last, r)) {
      last.merged.push(r);
      const names = last.merged.map((m) => sentName(m.summary));
      last.summary = `נשלחו בקשות זמינות ל-${names.length} מרצים: ${names.join(", ")}`;
      continue;
    }
    if (last && canMerge(last, r)) {
      last.merged.push(r);
      last.changes = [...last.changes, ...r.changes.filter((c) => !last.changes.includes(c))];
      if (last.category !== r.category) last.category = "details";
      last.tag = null;
      const labels = [...new Set(last.changes.map(labelOf))];
      last.summary = `עודכנו ${labels.length} פרטים: ${labels.slice(0, 3).join(", ")}${labels.length > 3 ? "…" : ""}`;
      continue;
    }
    out.push({ ...r, changes: [...(r.changes || [])], merged: [r] });
  }
  return out;
}

// כמה שורות בכל קטגוריה — לצ׳יפים שמעל היומן (רק קטגוריות שיש בהן משהו).
export function categoryCounts(rows) {
  const counts = {};
  for (const r of rows) counts[r.category] = (counts[r.category] || 0) + 1;
  return counts;
}

// ״היום 12:51״, ״אתמול 11:58״, ״17/12 10:34״ (ושנה, אם זו לא השנה הנוכחית).
export function whenLabel(at, now = new Date()) {
  const d = new Date(at);
  const time = d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem" });
  const day = (x) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  const yesterday = new Date(now.getTime() - 86400000);
  if (day(d) === day(now)) return `היום ${time}`;
  if (day(d) === day(yesterday)) return `אתמול ${time}`;
  const [y, m, dd] = day(d).split("-");
  return `${dd}/${m}${y !== day(now).slice(0, 4) ? `/${y.slice(2)}` : ""} ${time}`;
}
