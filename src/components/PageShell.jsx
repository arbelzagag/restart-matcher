// מכולת עמוד אחידה לכל מסכי האפליקציה.
// קובעת רוחב, padding, כותרת עמוד וריווח סקציות זהים בכל מקום.

const WIDTHS = {
  narrow: "max-w-3xl",   // פרופיל, טפסים
  normal: "max-w-[1100px]", // רוב המסכים
  wide: "max-w-[1240px]",   // דשבורד עם טבלאות רחבות
};

export function PageShell({ title, subtitle, actions, width = "normal", headerAtEnd, children }) {
  const max = WIDTHS[width] || WIDTHS.normal;
  return (
    <div className={`mx-auto w-full ${max} px-5 py-7 md:px-8 md:py-8`}>
      {(title || actions) && !headerAtEnd && (
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            {title && <h1 className="text-[26px] font-bold leading-tight text-foreground">{title}</h1>}
            {subtitle && <p className="mt-1.5 text-[15px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
        </header>
      )}
      {children}
    </div>
  );
}

export default PageShell;