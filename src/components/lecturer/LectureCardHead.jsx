import { Building2, User } from "lucide-react";
import { formatDateLong } from "@/lib/lecturer-format";

export const OPEN_DATE_TEXT = "מועד פתוח, ייקבע בהמשך";

// כותרת אחידה לכל כרטיס הרצאה/פנייה במסכי המרצה: סוג הלקוח ושמו, ולצדם המועד.
// onOpen — בכרטיסים שיש בהם כפתורי תשובה: שם הלקוח הופך לכפתור שפותח את ״פרטי ההרצאה״,
// כדי שגם במקלדת אפשר להגיע לחלון (בעכבר — לחיצה בכל מקום בכרטיס, ראו LectureOpenable).
export default function LectureCardHead({ item, size = "md", onOpen, children }) {
  const Icon = item.customerType === "individual" ? User : Building2;
  // מועד פתוח (בקשה שנשלחה בלי תאריך ושעה) — אותו ניסוח כמו RequestWhen.
  const when = item.openDate && !item.date ? OPEN_DATE_TEXT : [item.date ? formatDateLong(item.date) : "מועד יימסר בהמשך", item.time].filter(Boolean).join(" · ");
  const big = size === "lg";
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-label={item.customerType === "individual" ? "לקוח פרטי" : "ארגון"}
            className={`flex shrink-0 items-center justify-center rounded-lg bg-[#e0f4f7] text-[#00808f] ${big ? "h-9 w-9" : "h-7 w-7"}`}
          >
            <Icon className={big ? "h-[18px] w-[18px]" : "h-4 w-4"} />
          </span>
          <h3 className={`m-0 min-w-0 truncate font-bold leading-tight text-[#25383D] ${big ? "text-[20px] md:text-[22px]" : "text-[16px]"}`}>
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                aria-haspopup="dialog"
                className="max-w-full truncate rounded text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]"
              >
                {item.org || "לקוח טרם נקבע"}
              </button>
            ) : (
              item.org || "לקוח טרם נקבע"
            )}
          </h3>
        </span>
        <span className={`whitespace-nowrap font-semibold text-[#00808f] ${big ? "text-[15px]" : "text-[13.5px]"}`}>{when}</span>
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}