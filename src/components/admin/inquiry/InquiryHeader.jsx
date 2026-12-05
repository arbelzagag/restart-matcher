import { Link } from "@tanstack/react-router";
import { ArrowRight, Globe, Phone } from "lucide-react";
import StageTrack from "./StageTrack";

export default function InquiryHeader({ title, subtitle, source, stageNum, onSelectStage, busy, pendingStage }) {
  const fromSite = source === "website";
  return (
    <header className="rise-anim space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary">
        <ArrowRight className="h-3.5 w-3.5" /> ללוח הראשי
      </Link>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-primary">
          {fromSite ? <Globe className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          {source ? (fromSite ? "פנייה מטופס האתר" : "פנייה טלפונית") : "פנייה חדשה"}
        </div>
        <h1 className="text-[30px] font-bold leading-tight tracking-tight text-foreground md:text-[38px]">{title}</h1>
        {subtitle && <p className="text-[15px] text-muted-foreground">{subtitle}</p>}
      </div>
      <StageTrack current={stageNum} onSelect={onSelectStage} busy={busy} pending={pendingStage} />
    </header>
  );
}