import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import { StageBadge } from "@/components/lecturer/StageBadge";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { formatIlPhone } from "@/lib/phone-format";

// כרטיס זהות קומפקטי בעמוד המרצה — תמונה, שם וסטטוס, שורת פרטים, ערכים, ופעולות קשר משמאל.
export default function LecturerIdentityCard({ name, stage, lecturesDone, phone, email, photoUrl, children }) {
  const meta = [`${lecturesDone} הרצאות`, formatIlPhone(phone), email].filter(Boolean);
  return (
    <div className="lp-card rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center gap-5">
        <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full border-2 border-card bg-accent" style={{ boxShadow: "0 0 0 1px hsl(var(--border))" }}>
          <img src={photoUrl || DEFAULT_LECTURER_LOGO} alt={name} className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[22px] font-bold leading-tight text-foreground">{name}</h2>
            <StageBadge stage={stage} size="sm" />
          </div>
          <p className="mt-1 truncate text-[14px] text-muted-foreground" dir="rtl">
            {meta.map((m, i) => (
              <span key={i}>
                {i > 0 && <span className="mx-2 opacity-50">·</span>}
                <span dir={m === email || m === formatIlPhone(phone) ? "ltr" : undefined}>{m}</span>
              </span>
            ))}
          </p>
        </div>
        <LecturerContactButtons phone={phone} name={name} labeled />
      </div>
      {children}
    </div>
  );
}