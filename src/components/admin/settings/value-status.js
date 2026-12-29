// מה הלקוחות רואים: הטופס מציג ערך לא מוסתר שמשויך אליו לפחות מרצה אחד (loadFormValues).
export function valueStatus(v) {
  if (v.hidden) return { key: "hidden", label: "מוסתר" };
  if (!v.lecturerIds.length) return { key: "unlinked", label: "לא מופיע ללקוחות: אין מרצה" };
  if (!v.activeLecturers) return { key: "inactive", label: "מופיע ללקוחות, אבל אין מרצה פעיל" };
  return { key: "shown", label: "מופיע ללקוחות" };
}
export const lecturersText = (n) => (n === 0 ? "אין מרצים" : n === 1 ? "מרצה אחד" : `${n} מרצים`);
export const inquiriesText = (n) => (n === 0 ? "אין פניות" : n === 1 ? "פנייה אחת" : `${n} פניות`);
