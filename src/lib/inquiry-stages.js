// תצוגה בלבד: משפחות הצבע של השלבים ומה פתוח כברירת מחדל בכל שלב.
// אין כאן סטטוסים, מעברים או נתונים — רק מיפוי חזותי על גבי אותן משפחות צבע של הלוח הראשי.
export const FAMILIES = {
  sales: {
    key: "sales",
    title: "מכירה ובירור",
    chip: "bg-board-sales-soft text-board-sales",
    soft: "bg-board-sales-soft",
    text: "text-board-sales",
    dot: "bg-board-sales",
    fill: "bg-board-sales text-white",
    border: "border-board-sales/30",
    ring: "ring-board-sales/35",
  },
  match: {
    key: "match",
    title: "התאמה ושיבוץ",
    chip: "bg-board-match-soft text-board-match",
    soft: "bg-board-match-soft",
    text: "text-board-match",
    dot: "bg-board-match",
    fill: "bg-board-match-fill text-[#24324a]",
    border: "border-board-match/30",
    ring: "ring-board-match/35",
  },
  ops: {
    key: "ops",
    title: "תפעול וביצוע",
    chip: "bg-board-ops-soft text-board-ops",
    soft: "bg-board-ops-soft",
    text: "text-board-ops",
    dot: "bg-board-ops",
    fill: "bg-board-ops text-white",
    border: "border-board-ops/30",
    ring: "ring-board-ops/35",
  },
};

export const FAMILY_ORDER = [FAMILIES.sales, FAMILIES.match, FAMILIES.ops];

// שלב 1–2 מכירה ובירור · 3–4 התאמה ושיבוץ · 5–6 תפעול וביצוע
export const familyOf = (num) => FAMILIES[num <= 2 ? "sales" : num <= 4 ? "match" : "ops"];

// קבוצות המידע שנפתחות כברירת מחדל בכל שלב. המנהל יכול לפתוח ולכווץ כל קבוצה ידנית.
export const OPEN_SECTIONS = {
  1: ["client", "content", "logistics", "audience", "clientNotes", "notes"],
  2: ["client", "content", "logistics", "audience", "deal"],
  3: ["content", "logistics", "audience"],
  4: ["deal", "content"],
  5: [],
  6: [],
};

export const openSectionsOf = (num) => OPEN_SECTIONS[num] || OPEN_SECTIONS[1];