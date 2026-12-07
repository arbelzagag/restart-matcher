import { familyOf } from "@/lib/inquiry-stages";
import { cn } from "@/lib/utils";

// שורת פתיחה של אזור העבודה: מטרת השלב הנוכחי, בגוון המשפחה שלו.
export default function StageFocus({ stageNum, guide }) {
  if (!guide?.goal) return null;
  const fam = familyOf(stageNum);
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl px-3.5 py-2.5", fam.soft)}>
      <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", fam.dot)} />
      <p className="text-[13px] leading-relaxed text-foreground/85">
        <span className={cn("font-bold", fam.text)}>מטרת השלב · </span>
        {guide.goal}
      </p>
    </div>
  );
}