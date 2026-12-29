// הודעות מערכת (ביטול שיבוץ, החלפת מרצה) — נרשמות ביומן הפעילות, לא בהיסטוריית הטיפול.
// תיעודים ישנים שנכתבו כ״הערה פנימית״ מזוהים לפי הנוסח, ומוצגים ביומן במקום בהיסטוריה.
export const isSystemNote = (a) =>
  a?.activity_type === "internal_note" &&
  (/^השיבוץ של .+ בוטל/.test(String(a.summary || "")) || String(a.summary || "").startsWith("החלפת מרצה:"));

// הערה שהמערכת כתבה בעצמה (גם ישנה וגם הערת השחזור מהארכיון, שכן מוצגת בהיסטוריית הטיפול) — לא ניתנת לעריכה.
export const isAutoNote = (a) =>
  isSystemNote(a) ||
  (a?.activity_type === "internal_note" && /^(ההרצאה|הפנייה) שוחזרה מהארכיון לשלב /.test(String(a.summary || "")));
