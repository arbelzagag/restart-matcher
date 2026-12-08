import { cn } from "@/lib/utils";
import { SIGNAL } from "@/lib/signal-tones";

// חיווי תפעולי קומפקטי: אייקון + טקסט בצבע הסמנטי — אותו גודל ומשקל בכל מקום. בלי רקע מלא.
export default function SignalText({ tone, icon: Icon, title, className, children }) {
  return (
    <span title={title} className={cn("inline-flex min-w-0 items-center gap-1 text-[12px] font-semibold leading-snug", SIGNAL[tone], className)}>
      {Icon && <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}