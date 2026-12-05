import { REGIONS, LECTURE_MODES, LANGUAGES } from "@/lib/lecturer-enums";

// סטטוס נבחר בלשוניות (בחירה אחת); שאר הקבוצות בפאנל — בחירה מרובה (או בתוך קבוצה, וגם בין קבוצות).
export const EMPTY_FILTERS = { stage: "", value: [], region: [], mode: [], language: [], experience: [], account: [] };

export const SORTS = [
  { value: "rank", label: "דירוג, הכי הרבה הרצאות" },
  { value: "fewest", label: "הכי מעט הרצאות" },
  { value: "name", label: "שם, א עד ת" },
];

export function poolFilterDefs(lecturers) {
  const values = [...new Set(lecturers.flatMap((l) => l.topics))].sort((a, b) => a.localeCompare(b, "he"));
  return [
    { key: "value", label: "ערכים", options: values.map((v) => ({ value: v, label: v })), test: (l, v) => l.topics.includes(v) },
    { key: "region", label: "אזור פעילות", options: REGIONS, test: (l, v) => l.regions.includes(v) },
    { key: "mode", label: "אופן הרצאה", options: LECTURE_MODES, test: (l, v) => l.lecture_modes.includes(v) },
    { key: "language", label: "שפת הרצאה", options: LANGUAGES, test: (l, v) => l.languages.includes(v) },
    {
      key: "experience", label: "ניסיון",
      options: [{ value: "none", label: "ללא הרצאות" }, { value: "some", label: "1 עד 4 הרצאות" }, { value: "many", label: "5 ומעלה" }],
      test: (l, v) => (v === "none" ? l.lecturesDone === 0 : v === "some" ? l.lecturesDone > 0 && l.lecturesDone < 5 : l.lecturesDone >= 5),
    },
    {
      key: "account", label: "חשבון במערכת",
      options: [{ value: "yes", label: "מחובר" }, { value: "no", label: "טרם התחבר" }],
      test: (l, v) => (v === "yes") === !!l.user_id,
    },
  ];
}

export const matchesGroups = (l, defs, filters) =>
  defs.every((d) => !filters[d.key].length || filters[d.key].some((v) => d.test(l, v)));

export const optionCounts = (list, def) =>
  Object.fromEntries(def.options.map((o) => [o.value, list.filter((l) => def.test(l, o.value)).length]));

export const activeGroupCount = (defs, filters) => defs.reduce((n, d) => n + filters[d.key].length, 0);

export const clearGroups = (filters) => ({ ...EMPTY_FILTERS, stage: filters.stage });

export const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function sortPool(rows, sort) {
  if (sort === "name") return [...rows].sort((a, b) => a.l.name.localeCompare(b.l.name, "he"));
  if (sort === "fewest") return [...rows].sort((a, b) => a.l.lecturesDone - b.l.lecturesDone);
  return rows;
}