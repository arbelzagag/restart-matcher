import { Image } from "@/components/ui/image";

const LECTURE_PHOTO =
  "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/eb3d0fe1af2029507c8a69e13f1ba95e_generated_image.png";

// תמונת ההרצאה של מסך הכניסה — רצועה עליונה במובייל, פאנל צדדי במחשב.
export default function AuthPhoto() {
  return (
    <div className="auth-photo relative order-first h-[38vh] min-h-[240px] overflow-hidden rounded-br-[56px] lg:order-none lg:h-auto lg:min-h-0 lg:rounded-[28px]">
      <Image src={LECTURE_PHOTO} alt="מרצה על הבמה מול קהל" fittingType="fill" focalPointX={0.5} focalPointY={0.4} className="h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
      <p className="absolute bottom-8 right-8 hidden max-w-[360px] text-[22px] font-semibold leading-snug text-white lg:block">
        כל הרצאה היא סיפור של התחלה חדשה
      </p>
    </div>
  );
}