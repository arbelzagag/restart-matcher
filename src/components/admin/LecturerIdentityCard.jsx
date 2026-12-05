import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { formatIlPhone } from "@/lib/phone-format";
import { LECTURER_STAGES, toKey } from "@/lib/lecturer-enums";

// צבע הנקודה לפי שלב המרצה — זהה לכרטיסי המאגר.
const DOT = {
  active: { bg: "#4e9b76", ring: "#e1eee7" },
  onboarding: { bg: "#d19a2a", ring: "#f6ecd6" },
  inactive: { bg: "#94a3a5", ring: "#e9eeee" },
};

// כרטיס זהות קומפקטי בעמוד המרצה — תמונה וסטטוס מתחתיה, שם ושורת פרטים, ערכים, ופעולות קשר משמאל.
export default function LecturerIdentityCard({ name, stage, lecturesDone, phone, email, photoUrl, children }) {
  const phoneText = formatIlPhone(phone);
  const meta = [`${lecturesDone} הרצאות`, phoneText, email].filter(Boolean);
  const dot = DOT[toKey(LECTURER_STAGES, stage)] || DOT.inactive;
  return (
    <div className="lp-card rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex shrink-0 flex-col items-center gap-2">
          <div className="h-[72px] w-[72px] overflow-hidden rounded-[18px] border-2 border-white bg-accent shadow-[0_3px_12px_rgba(18,54,59,.16)]">
            <img src={photoUrl || DEFAULT_LECTURER_LOGO} alt={name} className="h-full w-full object-cover" />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-[1.3] tracking-[.035em] text-[#637679]">
            <span className="h-[7px] w-[7px] flex-none rounded-full" style={{ background: dot.bg, boxShadow: `0 0 0 3px ${dot.ring}` }} />
            <span>{stage}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-bold leading-tight text-foreground">{name}</h2>
          <p className="mt-1 truncate text-[14px] text-muted-foreground">
            {meta.map((m, i) => (
              <span key={i}>
                {i > 0 && <span className="mx-2 opacity-50">·</span>}
                <span dir={m === email || m === phoneText ? "ltr" : undefined}>{m}</span>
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