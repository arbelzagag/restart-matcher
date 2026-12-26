// הערת בדיקה (26.12): לוודא שה-builder רואה את הבראנץ׳ הזה. למחוק בשינוי הבא.
// שלבי הפתיחה של מרצה — מה עליו להשלים לפני שאזור המרצה נפתח לו.
//
// להוספת שלב:
// 1. כאן: רשומה ב-STEPS עם key ו-pending(service, lecturer) שמחזירה null כשהשלב הושלם,
//    או אובייקט עם הנתונים שהמסך צריך כשהשלב עוד פתוח. returning: true = שלב שהמרצה כבר עבר בעבר ועכשיו
//    נדרש שוב (למשל גרסה חדשה) — משנה את הנוסח במסך.
// 2. בצד הלקוח: רכיב ב-src/components/lecturer/onboarding/steps/ ורישום שלו לפי אותו key
//    ב-src/components/lecturer/onboarding/LecturerOnboarding.jsx.
// 3. פעולת השמירה של השלב: פונקציית שרת ב-src/lib/lecturer-onboarding-fns.js (שבודקת requireUser + findMyLecturer).
//
// הסדר ב-STEPS הוא סדר ההצגה. getLecturerAccess מחזיר את השלבים הפתוחים, ומסך הכניסה חוסם את אזור המרצה עד שאין כאלה.
// אכיפה בשרת לכל פעולות המרצה — שלב נפרד, עדיין לא מומש (היום החסימה היא במסך).
import { currentLegalDocument, hasAnyConsent, hasConsent } from "@/lib/legal-documents.server";

const STEPS = [
  {
    key: "privacy_policy",
    async pending(service, lecturer) {
      const doc = await currentLegalDocument(service, "privacy_policy");
      if (!doc) {
        console.error("Onboarding: no current privacy policy defined, lecturers are not asked to accept one");
        return null;
      }
      if (await hasConsent(service, lecturer.id, doc.id)) return null;
      // returning: המרצה כבר אישר גרסה קודמת — המסך מציג "עדכנו את מדיניות הפרטיות" במקום ברוכים הבאים.
      const returning = await hasAnyConsent(service, lecturer.id, "privacy_policy");
      return { returning, document: { id: doc.id, title: doc.title, url: doc.url } };
    },
  },
];

// השלבים שהמרצה עוד לא השלים, בסדר ההצגה: [{ key, ...data }].
// שגיאה בבדיקת שלב (למשל טבלה שעוד לא נוצרה) לא חוסמת את המרצה — השלב מדולג ונרשם בלוג.
export async function pendingOnboardingSteps(service, lecturer) {
  const out = [];
  for (const step of STEPS) {
    try {
      const data = await step.pending(service, lecturer);
      if (data) out.push({ key: step.key, ...data });
    } catch (e) {
      console.error(`Onboarding step ${step.key} check failed`, e?.message);
    }
  }
  return out;
}
