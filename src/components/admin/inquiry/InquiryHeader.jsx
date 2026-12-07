import { Link } from "@tanstack/react-router";
import { ArrowRight, Globe, Phone } from "lucide-react";
import StageTrack from "./StageTrack";
import SaveStatus from "./SaveStatus";

export default function InquiryHeader({ title, subtitle, source, stageNum, onSelectStage, busy, pendingStage, saveState }) {
  const fromSite = source === "website";
  return (
    <header className="rise-anim space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary">
        <ArrowRight className="h-3.5 w-3.5" /> ללוח הראשי
      </Link>
      <div className="space-y-2">
        <div className="sticky top-0 z-20 -mx-1 flex items-center gap-2 bg-background/95 px-1 py-1 text-[12px] font-bold uppercase tracking-[0.16em] text-primary backdrop-blur">
          {fromSite ? <Globe className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          {source ? (fromSite ? "פנייה מטופס האתר" : "פנייה טלפונית") : "פנייה חדשה"}
          <span className="ms-auto normal-case tracking-normal"><SaveStatus state={saveState} /></span>
        </div>
        <h1 className="text-[30px] font-bold leading-tight tracking-tight text-foreground md:text-[38px]">{title}</h1>
        {subtitle && <p className="text-[15px] text-muted-foreground">{subtitle}</p>}
      </div>
      <StageTrack current={stageNum} onSelect={onSelectStage} busy={busy} pending={pendingStage} />
    </header>
  );
}