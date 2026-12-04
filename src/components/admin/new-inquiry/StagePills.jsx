import { ArrowLeft } from "lucide-react";
import { STAGES } from "@/lib/stages";

// ששת שלבי הפנייה — הפנייה החדשה תמיד בשלב 1.
export default function StagePills({ current = 1 }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {STAGES.map((s, i) => {
        const active = s.num === current;
        return (
          <div key={s.status} className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${
                active ? "bg-accent text-accent-foreground ring-1 ring-primary/30" : "bg-muted text-muted-foreground"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  active ? "bg-primary text-primary-foreground" : "bg-foreground/60 text-background"
                }`}
              >
                {s.num}
              </span>
              {s.label}
            </span>
            {i < STAGES.length - 1 && <ArrowLeft className="h-3 w-3 text-muted-foreground/60" />}
          </div>
        );
      })}
    </div>
  );
}