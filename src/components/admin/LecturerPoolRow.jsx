// שורת מרצה במאגר: תמונה, שם ושורה אחת על המרצה, שני ערכים, מספר הרצאות וקשר. כל השורה פותחת את כרטיס המרצה.
import { ABOVE_ROW, Cell, Row, RowLink } from "@/components/Rows";
import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import { StageBadge } from "@/components/lecturer/StageBadge";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { useSignedPhoto } from "@/lib/lecturer-photo";

const MAX_VALUES = 2;
export const POOL_COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(0,1fr)_minmax(0,230px)_64px_104px_16px]";
export const POOL_HEAD = ["מרצה", "ערכים", "הרצאות", "קשר", ""];

export default function LecturerPoolRow({ lecturer: l, hasChanges }) {
  const photo = useSignedPhoto(l.profile_media_url);
  const values = l.topics || [];
  const more = values.length - MAX_VALUES;
  return (
    <Row cols={POOL_COLS} size="lg">
      <Cell className="flex items-center gap-3">
        <img src={photo || DEFAULT_LECTURER_LOGO} alt="" className="h-11 w-11 shrink-0 rounded-full border border-border bg-accent object-cover" />
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <RowLink to="/lecturers/$lecturerId" params={{ lecturerId: l.id }} className="text-[15px]">{l.name}</RowLink>
            {/* תגית רק לחריג: מי שלא פעיל, ומי שעדכן פרטים ועוד לא נצפה (הכניסה לכרטיס מורידה אותה). */}
            {l.stageKey !== "active" && l.stage && <StageBadge stage={l.stage} size="sm" />}
            {hasChanges && <span className="whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">פרטים עודכנו</span>}
          </div>
          {l.bio && <p className="m-0 truncate text-[13px] text-muted-foreground">{l.bio}</p>}
        </div>
      </Cell>
      <Cell className="flex items-center gap-1.5 text-[13.5px] max-md:hidden">
        <span title={values.join(" · ")} className="truncate">{values.slice(0, MAX_VALUES).join(" · ") || <span className="text-muted-foreground">–</span>}</span>
        {more > 0 && <bdi dir="ltr" className="shrink-0 text-muted-foreground">+{more}</bdi>}
      </Cell>
      <Cell className="tabular-nums max-md:hidden">{l.lecturesDone || <span className="text-muted-foreground">–</span>}</Cell>
      <Cell><div className={`${ABOVE_ROW} w-fit`}><LecturerContactButtons phone={l.phone} name={l.name} lecturerId={l.id} /></div></Cell>
    </Row>
  );
}
