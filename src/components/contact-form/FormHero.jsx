import { Image } from "@/components/ui/image";

const HERO = "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/3ec6f11de58d6f554cc84a42f78b90b4_generated_image.png";

// באנר עליון בהשראת אתר RESTART, תמונת במה עם שכבת כחול כהה.
export default function FormHero({ title, description }) {
  return (
    <header className="relative overflow-hidden bg-brand-navy">
      {/* המרצה בצד אחד בלבד, דוהה בצורה נקייה לכחול לכיוון הטקסט */}
      <div className="absolute inset-y-0 left-0 w-full sm:w-[48%]">
        <Image src={HERO} alt="מרצה של RESTART על הבמה מול קהל" className="h-full w-full" focalPointX={0.2} focalPointY={0.35} />
        <div className="absolute inset-0 bg-gradient-to-l from-brand-navy via-brand-navy/40 to-transparent" />
      </div>
      <div className="absolute inset-0 bg-brand-navy/60 sm:hidden" />
      <div className="relative mx-auto max-w-[680px] px-6 pb-24 pt-10 text-brand-navy-foreground sm:pb-28 sm:pt-20">
        <span className="text-[13px] font-bold tracking-[0.2em] text-brand-cyan">RESTART</span>
        <h1 className="mt-2 text-[30px] font-bold leading-tight sm:text-[38px]">{title}</h1>
        {description && <p className="mt-2 max-w-[520px] text-[16px] leading-relaxed opacity-90">{description}</p>}
      </div>
    </header>
  );
}