import { useState } from "react";
import PrivacyPolicyStep from "@/components/lecturer/onboarding/steps/PrivacyPolicyStep";

// מסך הפתיחה של המרצה — מסך מלא, בלי תפריט ובלי סגירה: אזור המרצה נפתח רק כשכל השלבים הושלמו.
// השלבים הפתוחים מגיעים מהשרת (getLecturerAccess → src/lib/lecturer-onboarding.server.js).
// להוספת שלב: רכיב ב-steps/ ורישום כאן לפי ה-key שהשרת מחזיר.
// רכיב שלב מקבל { step, onDone } ומסיים בשורת הכפתורים <OnboardingActions> מ-OnboardingActions.jsx (הכפתור הראשי שלו + התנתקות).
const STEP_COMPONENTS = {
  privacy_policy: PrivacyPolicyStep,
};

// השלבים שיש להם רכיב מסך. שלב שהשרת מחזיר בלי רכיב כאן לא חוסם את המרצה (אחרת היה נתקע במסך ריק).
export const knownOnboardingSteps = (steps = []) => steps.filter((s) => STEP_COMPONENTS[s.key]);

// steps — רק שלבים מוכרים (knownOnboardingSteps), לפחות אחד.
export default function LecturerOnboarding({ steps, onComplete }) {
  const [index, setIndex] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];
  const Step = STEP_COMPONENTS[step.key];
  const next = () => (index + 1 < steps.length ? setIndex(index + 1) : onComplete());
  // מרצה שכל השלבים שלו הם "עדכון" של משהו שכבר עבר — לא מקבל ברוכים הבאים.
  const returning = steps.every((s) => s.returning);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10" dir="rtl">
      <div className="surface-card w-full max-w-[520px] px-6 py-10 text-center sm:px-8">
        <p className="text-[13px] font-semibold text-muted-foreground">{returning ? "לפני שממשיכים" : "ברוכים הבאים ל-RESTART"}</p>
        {steps.length > 1 && (
          <p className="mt-1 text-[12px] text-muted-foreground">שלב {index + 1} מתוך {steps.length}</p>
        )}
        <div className="mt-5">
          <Step key={step.key} step={step} onDone={next} />
        </div>
      </div>
    </div>
  );
}
