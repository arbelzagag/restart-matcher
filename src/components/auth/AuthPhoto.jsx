import { Heart } from "lucide-react";
import { Image } from "@/components/ui/image";

const LECTURE_PHOTO =
  "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/992a650074662db17e32f34ad0aa7d0e_restart-stage.png";

// תמונת ההרצאה של מסכי הכניסה — רצועה עליונה במובייל, פאנל צדדי במחשב.
export default function AuthPhoto({ caption = "כל הרצאה היא סיפור של התחלה חדשה" }) {
  return (
    <div className="auth-photo relative order-first h-[38vh] min-h-[240px] overflow-hidden rounded-br-[56px] bg-brand-navy lg:order-none lg:h-auto lg:min-h-0 lg:rounded-[28px]">
      <Image src={LECTURE_PHOTO} alt="מרצה על הבמה מול קהל" fittingType="fill" focalPointX={0.5} focalPointY={0.35} className="h-full w-full scale-[1.02]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-navy/70 via-transparent to-warm/10" />
      <div className="auth-float absolute bottom-8 right-8 hidden max-w-[340px] items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur lg:flex">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-warm-soft text-warm">
          <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
        </span>
        <p className="text-[16px] font-semibold leading-snug text-brand-navy">{caption}</p>
      </div>
    </div>
  );
}