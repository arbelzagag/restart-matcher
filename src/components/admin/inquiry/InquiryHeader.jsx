import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, ExternalLink, Globe, Phone } from "lucide-react";
import StageTrack from "./StageTrack";
import { cn } from "@/lib/utils";

// כותרת הפנייה: ניווט חזרה, שם הלקוח כאלומנט החזותי החזק, ומועד/מקור/דחיפות כתגיות משניות.
export default function InquiryHeader({ title, subtitle, source, accountId, stageNum, onSelectStage, busy, pendingStage, urgency }) {
  const fromSite = source === "website";
  return (
    <header className="rise-anim">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowRight className="h-3.5 w-3.5" /> ללוח הראשי
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {source && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground">
              {fromSite ? <Globe className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
              {fromSite ? "טופס האתר" : "פנייה טלפונית"}
            </span>
          )}
          {urgency && (
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold", urgency.tone)}>
              <Clock className="h-3 w-3" /> {urgency.label}
            </span>
          )}
          {accountId && (
            <Link
              to="/accounts/$accountId"
              params={{ accountId }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ExternalLink className="h-3 w-3" /> כרטיס הלקוח
            </Link>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-[27px] font-bold leading-tight tracking-tight text-foreground md:text-[30px]">{title}</h1>
        {subtitle && <p className="text-[14px] font-medium text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="mt-5">
        <StageTrack current={stageNum} onSelect={onSelectStage} busy={busy} pending={pendingStage} />
      </div>
    </header>
  );
}