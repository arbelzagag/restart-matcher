// שפה סמנטית אחת לחיוויים תפעוליים בכל המערכת. צבע הקטגוריה אינו צבע של דחיפות, שגיאה או מצב.
export const SIGNAL = {
  urgent: "text-signal-urgent", // דחוף — אדום־קורל
  risk: "text-signal-risk", // בסיכון — אדום כהה
  blocking: "text-signal-urgent", // פרט חובה חסר שחוסם פעולה
  wait: "text-signal-wait", // ממתין לתשובה — גוון משני ניטרלי (המתנה אינה שגיאה)
  ok: "text-signal-ok", // אישר זמינות / ניתן לשבץ
  alt: "text-signal-alt", // הציע מועד חלופי
  sent: "text-signal-sent", // מונה: נשלחו — טורקיז
  declined: "text-signal-declined", // מונה: סירבו — אדום מעודן
  pending: "text-signal-pending", // מונה: ממתינים לתשובה — ענבר עדין (משך ההמתנה עצמו נשאר ניטרלי)
  neutral: "text-board-muted", // טרם נקבע (לא חוסם) / לא זמין
  action: "text-primary", // פעולה נדרשת שאינה שגיאה
};