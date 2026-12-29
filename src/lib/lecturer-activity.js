import { nowIL } from "@/lib/il-time";

// לכל מרצה: ההרצאה האחרונה שהתקיימה, ההרצאה הבאה (משובצת, מהיום והלאה) וכמה בקשות זמינות מחכות לתשובתו.
export function lecturerActivity(opportunities) {
  const today = nowIL().slice(0, 10);
  const m = {};
  const get = (id) => (m[id] ||= { last: "", next: "", nextOrg: "", pending: 0 });
  opportunities.forEach((o) => {
    const day = String(o.date || "").slice(0, 10);
    if (o.lecturer && day) {
      const s = get(o.lecturer);
      if (o.boardState === "done" && day > s.last) s.last = day;
      if (o.status === "אושרה" && o.boardState === "open" && day >= today && (!s.next || day < s.next)) Object.assign(s, { next: day, nextOrg: o.org || "" });
    }
    if (o.boardState !== "open" || (o.status !== "ממתין לתשובות" && o.status !== "מרצה נבחר")) return;
    (o.invited || []).forEach((r) => { if (r.status === "pending" && r.sendStatus !== "draft") get(r.lecturerId).pending += 1; });
  });
  return m;
}
