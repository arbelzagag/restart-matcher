// שורת מרצה במאגר — אותו מבנה כמו שורת לקוח: זהות מימין, מספרים באמצע, קשר משמאל. כל השורה פותחת את כרטיס המרצה.
import { ABOVE_ROW, Cell, Row, RowLink, Sub } from "@/components/Rows";
import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import { StageBadge } from "@/components/lecturer/StageBadge";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { REGIONS, toLabels } from "@/lib/lecturer-enums";
import { formatDate } from "@/lib/lecturer-format";
import { useSignedPhoto } from "@/lib/lecturer-photo";

const MAX = 2;
export const POOL_COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_132px_104px_16px] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_140px_128px_104px_104px_16px]";
export const POOL_HEAD = [
  { label: "מרצה", sort: "name", first: "asc" },
  { label: "ערכים" },
  { label: "הרצאות שהתקיימו", sort: "done", className: "max-md:hidden" },
  { label: "ההרצאה הבאה", sort: "next", first: "asc", className: "max-lg:hidden" },
  { label: "ממתין לתשובה", sort: "pending", className: "max-lg:hidden" },
  { label: "קשר" },
  "",
];

const Short = ({ items, sep, className }) => (
  <span title={items.join(sep)} className={`flex min-w-0 gap-1.5 ${className || ""}`}>
    <span className="truncate">{items.slice(0, MAX).join(sep)}</span>
    {items.length > MAX && <bdi dir="ltr" className="shrink-0 text-muted-foreground">+{items.length - MAX}</bdi>}
  </span>
);

export default function LecturerPoolRow({ lecturer: l, activity: s, hasChanges }) {
  const photo = useSignedPhoto(l.profile_media_url);
  const regions = toLabels(REGIONS, l.regions);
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
          {regions.length > 0 && <Short items={regions} sep=", " className="text-[13px] text-muted-foreground" />}
        </div>
      </Cell>
      <Cell className="text-[13.5px] max-md:hidden"><Short items={l.topics || []} sep=" · " /></Cell>
      <Cell className="tabular-nums max-md:hidden">
        {l.lecturesDone > 0 && <>{l.lecturesDone}<Sub>{s?.last && `אחרונה ${formatDate(s.last)}`}</Sub></>}
      </Cell>
      <Cell className="tabular-nums max-lg:hidden">{s?.next && <>{formatDate(s.next)}<Sub>{s.nextOrg}</Sub></>}</Cell>
      <Cell className="max-lg:hidden">{s?.pending > 0 && (s.pending === 1 ? "בקשה אחת" : `${s.pending} בקשות`)}</Cell>
      <Cell><div className={`${ABOVE_ROW} w-fit`}><LecturerContactButtons phone={l.phone} name={l.name} lecturerId={l.id} /></div></Cell>
    </Row>
  );
}
