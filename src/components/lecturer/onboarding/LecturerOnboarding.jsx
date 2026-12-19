import { useState } from "react";
import { LogOut } from "lucide-react";
import { useSecureLogout } from "@/lib/use-secure-logout";
import PrivacyPolicyStep from "@/components/lecturer/onboarding/steps/PrivacyPolicyStep";

// מסך הפתיחה של המרצה — מסך מלא, בלי תפריט ובלי סגירה: אזור המרצה נפתח רק כשכל השלבים הושלמו.
// השלבים הפתוחים מגיעים מהשרת (getLecturerAccess → src/lib/lecturer-onboarding.server.js).
// להוספת שלב: רכיב ב-steps/ ורישום כאן לפי ה-key שהשרת מחזיר. רכיב שלב מקבל { step, onDone }.
const STEP_COMPONENTS = {
  privacy_policy: PrivacyPolicyStep,
};

// השלבים שיש להם רכיב מסך. שלב שהשרת מחזיר בלי רכיב כאן לא חוסם את המרצה (אחרת היה נתקע במסך ריק).
export const knownOnboardingSteps = (steps = []) => steps.filter((s) => STEP_COMPONENTS[s.key]);

// steps — רק שלבים מוכרים (knownOnboardingSteps), לפחות אחד.
export default function LecturerOnboarding({ steps, onComplete }) {
  const logout = useSecureLogout();
  const known = steps;
  const [index, setIndex] = useState(0);
  const step = known[Math.min(index, known.length - 1)];
  const Step = STEP_COMPONENTS[step.key];
  const next = () => (index + 1 < known.length ? setIndex(index + 1) : onComplete());

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10" dir="rtl">
      <div className="surface-card w-full max-w-[480px] px-8 py-10 text-center">
        <p className="text-[13px] font-semibold text-muted-foreground">ברוכים הבאים ל-RESTART</p>
        {known.length > 1 && (
          <p className="mt-1 text-[12px] text-muted-foreground">שלב {index + 1} מתוך {known.length}</p>
        )}
        <div className="mt-5">
          <Step key={step.key} step={step} onDone={next} />
        </div>
        <button type="button" onClick={() => logout("/login")} className="btn-ghost mt-4 w-full">
          <LogOut className="h-4 w-4" /> התנתקות
        </button>
      </div>
    </div>
  );
}
