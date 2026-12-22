import { rankLecturers, ELIGIBLE_STAGES, MAX_CANDIDATES } from "@/lib/lecturer-ranking";

// המועמדים המרכזיים ושאר המאגר. העדפות הלקוח מושלמות לשלושה מועמדים כשירים:
// 0 העדפות → עד 3 המלצות מערכת · 1 → עד 2 · 2 → עד 1 · 3 → ללא.
// העדפה שכבר נשלחה אליה בקשה עדיין נספרת, והמלצות המערכת נבחרות מהדירוג הקיים בלי להחריג מי שכבר קיבל בקשה —
// כך מועמד שעבר לבקשות הזמינות אינו מוחלף במועמד חדש. מוצגים רק מי שאין לו בקשה פעילה, בלי כפילויות.
// refill — אחרי שכבר נשלחו בקשות (ממתינה לתשובות מרצים): המלצות המערכת נבחרות מתוך מי שעוד לא קיבל בקשה,
// כדי שלניר תמיד יהיו מרצים מומלצים נוספים לשלוח אליהם.
export function candidatesOf({ lecturers, preferred = [], liveIds = new Set(), values = [], refill = false }) {
  const byId = new Map(lecturers.map((l) => [l.id, l]));
  const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
  const rank = (list) => rankLecturers(list, values, eligible);
  const pref = [...new Set(preferred)].filter((id) => byId.has(id)).slice(0, MAX_CANDIDATES);
  const system = rank(eligible.filter((l) => !pref.includes(l.id) && !(refill && liveIds.has(l.id))))
    .slice(0, MAX_CANDIDATES - pref.length)
    .map((r) => r.lecturer.id);
  const source = new Map([...pref.map((id) => [id, "customer"]), ...system.map((id) => [id, "system"])]);

  const featured = rank([...source.keys()].filter((id) => !liveIds.has(id)).map((id) => byId.get(id)))
    .map((r) => ({ ...r, source: source.get(r.lecturer.id) }))
    .sort((a, b) => (a.source === "customer" ? 0 : 1) - (b.source === "customer" ? 0 : 1));
  const pool = rank(eligible.filter((l) => !source.has(l.id) && !liveIds.has(l.id)))
    .map((r) => ({ ...r, position: null, source: null }));
  return { featured, pool };
}