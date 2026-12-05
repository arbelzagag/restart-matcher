const HERO = "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/af3bb396c08d0faf6cb83d87ead2240e_generated_image.png";

const LOGO = "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/c44b987f1f8912cf28312022fc96c295_restart-logo.png";

// באנר עליון בהשראת אתר RESTART, תמונת במה עם שכבת כחול כהה.
export default function FormHero({ title, description }) {
  return (
    <header className="relative overflow-hidden bg-brand-navy">
      {/* המרצה בצד אחד בלבד, דוהה בצורה נקייה לכחול לכיוון הטקסט */}
      {/* התמונה מוצגת בשלמותה (ביחס המקורי) כדי שכל גוף המרצה ייראה */}
      <div className="absolute inset-y-0 left-0 w-full sm:left-[6%] sm:w-[34%] sm:[mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_75%)]">
        {/* תמונה רגילה — מוצגת מיד מהשרת, בלי תלות בטעינת הסקריפטים */}
        <img src={HERO} alt="מרצה של RESTART על הבמה מול קהל" className="h-full w-full object-cover" style={{ objectPosition: "50% 60%" }} />
      </div>
      <div className="absolute inset-0 bg-brand-navy/60 sm:hidden" />
      <div className="relative mx-auto max-w-[680px] px-6 pb-24 pt-10 text-brand-navy-foreground sm:pb-28 sm:pt-20">
        <div className="flex items-center gap-3 sm:gap-4">
          <img src={LOGO} alt="לוגו עמותת RESTART" width={56} height={56} className="h-12 w-12 shrink-0 rounded-full sm:h-14 sm:w-14" />
          <h1 className="text-[30px] font-bold leading-tight sm:text-[38px]">{title}</h1>
        </div>
        {description && <p className="mt-3 max-w-[520px] text-[16px] leading-relaxed opacity-90">{description}</p>}
      </div>
    </header>
  );
}