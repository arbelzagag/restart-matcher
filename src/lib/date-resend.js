// שליחת המועד הנוכחי של הפנייה לאישור — אחרי מועד פתוח או שינוי מועד.
// אותו כלל בממשק (ההודעה לניר) ובשרת (הפעולה עצמה).
// rows — בקשות הזמינות בצורה מנורמלת: { status, sendStatus, proposedDate, proposedTime, altDate }.
// status: "approved" / "declined" / "pending" / "cancelled" (כמו בתצוגת הפנייה).

// המועד שאליו נשלחה הבקשה שונה מהמועד הנוכחי של הפנייה (או שלא נשלח מועד בכלל).
const outdated = (r, date, time) => !r.proposedDate || r.proposedDate !== date || (r.proposedTime || "") !== time;

// מי מקבל את המועד: בקשות פעילות שנשלחו למועד אחר או בלי מועד — כולל מי שסימן עניין, הציע מועד או טרם ענה.
// מי שענה ״לא זמין / לא מתאים לי״ בלי להציע מועד — לא מקבל שוב (אפשר לשלוח לו ידנית).
export function resendTargets(rows = [], date, time) {
  if (!date || !time) return [];
  return rows.filter((r) =>
    r.sendStatus !== "draft" && r.status !== "cancelled" &&
    !(r.status === "declined" && !r.altDate) &&
    outdated(r, date, time)
  );
}
