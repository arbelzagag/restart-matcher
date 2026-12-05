import { LECTURER_STAGES, REGIONS, LECTURE_MODES, LANGUAGES } from "@/lib/lecturer-enums";

export const EMPTY_FILTERS = { stage: "", value: "", region: "", mode: "", language: "", account: "", experience: "" };

// הגדרת המסננים במאגר המרצים — לכל מסנן תווית, אפשרויות ובדיקה.
export function poolFilterDefs(lecturers) {
  const values = [...new Set(lecturers.flatMap((l) => l.topics))].sort((a, b) => a.localeCompare(b, "he"));
  return [
    { key: "stage", label: "סטטוס", options: LECTURER_STAGES, test: (l, v) => l.stageKey === v },
    { key: "value", label: "ערך", options: values.map((v) => ({ value: v, label: v })), test: (l, v) => l.topics.includes(v) },
    { key: "region", label: "אזור", options: REGIONS, test: (l, v) => l.regions.includes(v) },
    { key: "mode", label: "אופן הרצאה", options: LECTURE_MODES, test: (l, v) => l.lecture_modes.includes(v) },
    { key: "language", label: "שפה", options: LANGUAGES, test: (l, v) => l.languages.includes(v) },
    {
      key: "account", label: "חשבון במערכת",
      options: [{ value: "yes", label: "מחובר" }, { value: "no", label: "לא מחובר" }],
      test: (l, v) => (v === "yes") === !!l.user_id,
    },
    {
      key: "experience", label: "ניסיון",
      options: [{ value: "none", label: "ללא הרצאות" }, { value: "some", label: "1 עד 4 הרצאות" }, { value: "many", label: "5 הרצאות ומעלה" }],
      test: (l, v) => (v === "none" ? l.lecturesDone === 0 : v === "some" ? l.lecturesDone > 0 && l.lecturesDone < 5 : l.lecturesDone >= 5),
    },
  ];
}

export const matchesFilters = (l, defs, filters) => defs.every((d) => !filters[d.key] || d.test(l, filters[d.key]));