// מכולת עמוד אחידה לכל מסכי האפליקציה.
// קובעת רוחב, padding, כותרת עמוד וריווח סקציות זהים בכל מקום.
import PageHeader from "@/components/PageHeader";

const WIDTHS = {
  narrow: "max-w-3xl",   // פרופיל, טפסים
  normal: "max-w-[1100px]", // רוב המסכים
  wide: "max-w-[1240px]",   // דשבורד עם טבלאות רחבות
};

export function PageShell({ title, count, subtitle, back, actions, width = "normal", children }) {
  const max = WIDTHS[width] || WIDTHS.normal;
  return (
    <div className="page-cq">
    <div className={`mx-auto w-full ${max} px-5 py-7 md:px-8 md:py-8`}>
      {(title || actions) && <PageHeader title={title} count={count} subtitle={subtitle} back={back} actions={actions} className="mb-5" />}
      {children}
    </div>
    </div>
  );
}

export default PageShell;
