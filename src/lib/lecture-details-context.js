import { createContext, useContext } from "react";

// פתיחת חלון ״פרטי ההרצאה״ מכל מקום באזור המרצה. הספק (LectureDetailsProvider) עוטף את כל עמודי המרצה
// ב-routes/_authed/lecturer.jsx, וכל כרטיס הרצאה קורא ל-open(opportunityId, preview, { fromCalendar }).
//   opportunityId — מזהה ההזמנה (Opportunity), לא מזהה בקשת הזמינות.
//   preview — נתוני הכרטיס (ארגון, סוג לקוח, מועד) כדי שהכותרת תוצג מיד, לפני שהפרטים נטענים.
//   fromCalendar — נפתח מתוך הלוח עצמו, ולכן בלי כפתור ״הצג בלוח״.
// הקובץ בלי רכיבים — כדי שגם רכיבי הלוח יוכלו לייבא אותו בלי תלות מעגלית.
export const LectureDetailsContext = createContext(null);

// מחוץ לאזור המרצה (למשל רכיב משותף שמוצג באדמין) מחזיר null — והרכיב נשאר בהתנהגות הקודמת שלו.
export const useLectureDetails = () => useContext(LectureDetailsContext);
