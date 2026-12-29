import { cn } from "@/lib/utils";

// RESTORY — האות E מוחלפת באלמנט שלושת הקווים של RESTART, בטורקיז של הלוגו.
// הגאומטריה נמדדה מקובץ הלוגו המקורי (228×111 פיקסלים): שלושה קווים מקבילים בשיפוע זהה, בגובה אות רישית.
const BARS = ["0,3.2 22,0 22,5.2 0,8.4", "0,15.2 22,12 22,17.2 0,20.4", "0,27.2 22,24 22,29.2 0,32.4"];

// שלושת הקווים של הלוגו לבדם — כסימן רקע עדין.
export function LogoBars({ className }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 33" className={className}>
      {BARS.map((p) => <polygon key={p} points={p} />)}
    </svg>
  );
}

export default function RestoryWordmark({ className }) {
  return (
    <span dir="ltr" className={cn("inline-flex items-baseline font-bold leading-none tracking-[0.02em] text-foreground", className)}>
      <span className="sr-only">RESTORY</span>
      <span aria-hidden="true">R</span>
      <svg aria-hidden="true" viewBox="0 0 22 33" className="mx-[0.07em] h-[0.66em] w-[0.44em] shrink-0 fill-current text-logo">
        {BARS.map((p) => (
          <polygon key={p} points={p} />
        ))}
      </svg>
      <span aria-hidden="true">STORY</span>
    </span>
  );
}