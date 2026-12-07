import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

// כרטיס אזור בעמוד הבית: כותרת, מונה, תקציר פריטים וקישור לעמוד המלא.
export default function OverviewCard({ icon: Icon, title, count, countLabel, to, linkLabel, empty, children, delay = 0 }) {
  return (
    <section className="rise-anim surface-card flex min-w-0 flex-col p-4 sm:p-6 shadow-[0_9px_28px_rgba(18,54,59,0.06)]" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="h-5 w-5" />
          </span>
          <h2 className="text-[19px] font-bold text-foreground">{title}</h2>
        </div>
        <div className="text-left leading-none">
          <span className="text-[30px] font-bold text-primary">{count}</span>
          <span className="mt-1 block text-[12px] text-muted-foreground">{countLabel}</span>
        </div>
      </div>
      <div className="mt-5 flex-1 space-y-1.5">
        {children}
        {empty && <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-[14px] text-muted-foreground">{empty}</p>}
      </div>
      <Link to={to} className="group mt-5 inline-flex items-center gap-1.5 self-start text-[14px] font-semibold text-primary">
        {linkLabel}
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
      </Link>
    </section>
  );
}