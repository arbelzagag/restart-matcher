import { Check, Info } from "lucide-react";

// לקוח פרטי קיים עם אותו מייל: הפנייה משויכת אליו גם בלי בחירה (known-account), ואפשר לבחור לקוח חדש.
export default function PrivateMatchHint({ account, contact, isNew, used, onCreateNew, onUseExisting }) {
  if (!account || (!isNew && !used)) return null;
  const name = account.account_name || contact?.full_name || "ללא שם";
  const Icon = isNew ? Info : Check;
  return (
    <p className="mt-1.5 flex items-start gap-1 text-[12px] leading-5 text-foreground">
      <Icon className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">
        {isNew ? <>ייווצר לקוח חדש, אף שיש לקוח עם המייל הזה: <b className="font-semibold">{name}</b>.</> : <>כבר יש לקוח פרטי עם המייל הזה, והפנייה תשויך אליו: <b className="font-semibold">{name}</b>.</>}{" "}
        <button type="button" onClick={isNew ? onUseExisting : onCreateNew} className="font-semibold text-primary underline underline-offset-2">
          {isNew ? "לשייך ללקוח הקיים" : "ליצור לקוח חדש"}
        </button>
      </span>
    </p>
  );
}
