import { Building2, User, MapPin, Activity, Phone } from "lucide-react";
import { formatDateLong } from "@/lib/lecturer-format";
import { formatIlPhone as formatPhone } from "@/lib/phone-format";
import { placeOf } from "@/components/lecturer/LectureCardFacts";
import { OPEN_DATE_TEXT } from "@/components/lecturer/LectureCardHead";
import { cn } from "@/lib/utils";

// גרסה קומפקטית של כרטיס ההרצאה — אותה היררכיה: סוג לקוח ושמו · מועד, ואז מקום ופורמט · מצב ותיאום · פרטי קשר.
// inherit — צבעי הטקסט נלקחים מהרקע (למשל בלוק צבעוני ביומן).
export default function LectureCardCompact({ item, status, showDate = true, inherit = false, aside }) {
  const Icon = item.customerType === "individual" ? User : Building2;
  const when = item.openDate && !item.date ? (showDate ? OPEN_DATE_TEXT : "") : [showDate && (item.date ? formatDateLong(item.date) : "מועד יימסר בהמשך"), item.time].filter(Boolean).join(" · ");
  const contact = [item.contact, item.contactPhone && formatPhone(item.contactPhone)].filter(Boolean).join(" · ");
  const facts = [[MapPin, placeOf(item)], status && [Activity, status], contact && [Phone, contact]].filter(Boolean);
  const muted = inherit ? "opacity-80" : "text-[#5d7378]";
  return (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-label={item.customerType === "individual" ? "לקוח פרטי" : "ארגון"}
            className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", inherit ? "bg-white/60" : "bg-[#e0f4f7] text-[#00808f]")}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          <p className={cn("m-0 truncate text-[15px] font-bold leading-tight", !inherit && "text-[#25383D]")}>{item.org || "לקוח טרם נקבע"}</p>
        </div>
        {aside}
      </div>
      {when && <p className={cn("m-0 mt-1 text-[13px] font-semibold", inherit ? "opacity-90" : "text-[#00808f]")}>{when}</p>}
      <div className={cn("mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px]", muted)}>
        {facts.map(([FIcon, text]) => (
          <span key={text} className="inline-flex min-w-0 items-center gap-1">
            <FIcon className="h-3 w-3 shrink-0" />
            <span className="truncate">{text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}