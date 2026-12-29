import { MapPin, Activity, Phone } from "lucide-react";
import { formatIlPhone as formatPhone } from "@/lib/phone-format";

// גוף אחיד לכרטיסי ההרצאה: מקום ופורמט · מצב ותיאום · פרטי קשר (רק כשיש).
export function placeOf(r) {
  if (r.format === "virtual") return "וירטואלי";
  if (r.format === "physical") return `${r.location || "מיקום יימסר בהמשך"} · פיזי`;
  return r.location || "מיקום יימסר בהמשך";
}

export default function LectureCardFacts({ item, status }) {
  const contact = [item.contact, item.contactPhone && formatPhone(item.contactPhone)].filter(Boolean).join(" · ");
  const rows = [
    [MapPin, "מקום ופורמט", placeOf(item)],
    status && [Activity, "מצב ותיאום", status],
    contact && [Phone, "פרטי קשר", contact],
  ].filter(Boolean);
  return (
    <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-[#e3ecee] pt-3 sm:grid-cols-3">
      {rows.map(([Icon, label, value]) => (
        <FactRow key={label} icon={Icon} label={label}>{value}</FactRow>
      ))}
    </dl>
  );
}

// שורת פרט אחת (אייקון, תווית וערך) — משותפת לכרטיסים ולחלון ״פרטי ההרצאה״ (LectureDetailsView), כדי שייראו אותו דבר.
export function FactRow({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-2 text-[14.5px] text-[#25383D]">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#00808f]" />
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="m-0 break-words">{children}</dd>
      </div>
    </div>
  );
}