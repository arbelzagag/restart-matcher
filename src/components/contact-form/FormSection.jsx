// אזור ממוספר בטופס הציבורי — מספר, כותרת, הסבר קצר והשדות.
// הכניסה מונפשת ב-CSS כדי שהשדות יופיעו מיד גם לפני שהסקריפטים של הדף נטענו.
export default function FormSection({ index, title, subtitle, done, children }) {
  return (
    <section
      className="rise-anim border-t border-border pt-6 first:border-t-0 first:pt-0"
      style={{ animationDelay: `${0.1 * index}s` }}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold tabular-nums transition-colors duration-300 ${
            done ? "bg-primary text-primary-foreground" : "bg-accent text-primary"
          }`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold leading-tight text-foreground sm:text-[20px]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[14px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}