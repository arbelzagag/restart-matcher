import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// תיבת טקסט לשדות ארוכים: גדולה מההתחלה, ומתרחבת לפי התוכן.
export default function AutoTextarea({ value, minRows = 4, className, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      dir="rtl"
      rows={minRows}
      value={value}
      className={cn("resize-none overflow-hidden leading-relaxed", className)}
      {...props}
    />
  );
}