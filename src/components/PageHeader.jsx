// כותרת אחידה לכל העמודים: חזרה (עיגול) ושם מימין, מספר קטן ליד השם, והפעולה הראשית תמיד משמאל.
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const PAGE_TITLE = "text-[22px] font-bold leading-tight text-foreground";

// from — העמוד שממנו נכנסו: חזרה אחורה בהיסטוריה (לאותו מקום בעמוד); בלי היסטוריה — מעבר לעמוד עצמו. to — היעד כשאין from.
export function BackButton({ from, to, label }) {
  const router = useRouter();
  return (
    <Link
      to={from || to}
      title={label}
      aria-label={label}
      onClick={(e) => {
        if (!from || !router.history.canGoBack()) return;
        e.preventDefault();
        router.history.back();
      }}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

export default function PageHeader({ title, count, subtitle, back, actions, className }) {
  return (
    // הפעמון צף בפינה השמאלית העליונה — במסך מחשב צר משאירים לו מקום ליד הפעולות.
    <header className={cn("flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-3", actions && "page-header-actions", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {back}
        <div className="min-w-0">
          <h1 className={PAGE_TITLE}>
            {title}
            {count != null && <span className="ms-2 text-[15px] font-medium tabular-nums text-muted-foreground">{count}</span>}
          </h1>
          {subtitle && <p className="mt-1 text-[14px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
