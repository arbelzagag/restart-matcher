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

// הכרטיסים שפתוחים כברירת מחדל בכל שלב — רק מה שעובדים איתו עכשיו; השאר סגורים, עם תצוגה מקדימה.
// client הלקוח · lecture פרטי ההרצאה · contact ניהול הטיפול · deal מחיר ותשלום.
// כרטיס שחסר בו פרט שנדרש לצעד הבא נפתח מעצמו, ופתיחה או סגירה ידנית גוברת.
const OPEN_SECTIONS = {
  new: ["client", "content", "logistics", "audience", "contact"],
  1: ["client", "lecture", "contact"],
  2: ["lecture", "contact"],
  3: ["contact"],
  4: ["contact"],
  5: ["contact"],
  6: ["deal"],
  closed: [],
};

export const openSectionsOf = (key) => OPEN_SECTIONS[key] || [];
