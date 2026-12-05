import { useRef } from "react";
import { RotateCcw } from "lucide-react";
import { WA_VARS, DEFAULT_WA_TEMPLATE, fillWaTemplate } from "@/lib/whatsapp-template";

// עריכת נוסח הוואטסאפ: טקסט חופשי, הוספת משתנים {{...}} ותצוגה מקדימה.
export default function WhatsAppComposer({ value, onChange, previewValues }) {
  const ref = useRef(null);
  const insert = (key) => {
    const el = ref.current;
    const token = `{{${key}}}`;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + token + value.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + token.length, start + token.length); });
  };

  return (
    <div className="mt-3 space-y-2.5 border-t border-border/60 pt-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold text-foreground">נוסח הודעת הוואטסאפ</span>
        {value !== DEFAULT_WA_TEMPLATE && (
          <button type="button" onClick={() => onChange(DEFAULT_WA_TEMPLATE)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary">
            <RotateCcw className="h-3 w-3" /> נוסח ברירת מחדל
          </button>
        )}
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        maxLength={1000}
        className="w-full resize-none rounded-xl border border-border bg-background/60 px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none"
      />
      <div className="flex flex-wrap gap-1.5">
        {WA_VARS.map((v) => (
          <button key={v.key} type="button" onClick={() => insert(v.key)} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
            + {v.label}
          </button>
        ))}
      </div>
      {previewValues && (
        <p className="whitespace-pre-wrap rounded-xl bg-accent/50 px-3 py-2 text-[12px] leading-relaxed text-foreground">
          <span className="font-bold text-primary">תצוגה מקדימה: </span>{fillWaTemplate(value, previewValues)}
        </p>
      )}
    </div>
  );
}