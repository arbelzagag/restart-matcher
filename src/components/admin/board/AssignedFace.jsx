import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { formatIlPhone } from "@/lib/phone-format";
import FacePopover from "./FacePopover";

// המרצה המשובץ בשורת ״מתוכננת״ — תמונה בלבד; בחלונית: הרצאות, טלפון, קשר ומעבר לכרטיס המרצה.
export default function AssignedFace({ lecturer, preferred }) {
  const done = lecturer.lecturesDone;
  return (
    <FacePopover lecturer={lecturer} preferred={preferred} label="פרטי המרצה" size={32}>
      {() => (
        <>
          <div className="mt-0.5 text-[12.5px] leading-snug text-board-muted">
            {preferred && <div>העדפת הלקוח</div>}
            <div>{!done ? "עוד אין הרצאות שהתקיימו" : done === 1 ? "הרצאה אחת שהתקיימה" : `${done} הרצאות שהתקיימו`}</div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {lecturer.phone && <bdi dir="ltr" className="text-[13px] tabular-nums text-board-ink">{formatIlPhone(lecturer.phone) || lecturer.phone}</bdi>}
            <LecturerContactButtons phone={lecturer.phone} name={lecturer.name} lecturerId={lecturer.id} />
          </div>
          <LecturerLink lecturerId={lecturer.id} className="mt-2 inline-flex min-h-8 w-full items-center justify-center rounded-lg border border-board-line bg-card text-[13px] font-bold text-board-ink hover:bg-secondary hover:no-underline">
            לכרטיס המרצה ←
          </LecturerLink>
        </>
      )}
    </FacePopover>
  );
}
