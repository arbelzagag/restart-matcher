// שורת מרצה במאגר — אותו מבנה כמו שורת לקוח: זהות מימין, ועמודות לבחירה בכפתור ״עמודות״. כל השורה פותחת את כרטיס המרצה.
// הטלפון נערך כאן; האימייל קשור לכניסה של המרצה למערכת, ולכן נערך רק בכרטיס שלו.
import { Cell, Row, RowLink, Sub } from "@/components/Rows";
import ContactValue from "@/components/ContactValue";
import { NextDate } from "@/components/StageLabel";
import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import { StageBadge } from "@/components/lecturer/StageBadge";
import { REGIONS, toLabels } from "@/lib/lecturer-enums";
import { formatDate } from "@/lib/lecturer-format";
import { useSignedPhoto } from "@/lib/lecturer-photo";

const MAX = 2;
const Short = ({ items, sep, className }) => (
  <span title={items.join(sep)} className={`flex min-w-0 gap-1.5 ${className || ""}`}>
    <span className="truncate">{items.slice(0, MAX).join(sep)}</span>
    {items.length > MAX && <bdi dir="ltr" className="shrink-0 text-muted-foreground">+{items.length - MAX}</bdi>}
  </span>
);

const PhoneCell = ({ lecturer: l, onSavePhone }) => <ContactValue kind="phone" value={l.phone} name={l.name} onSave={(v) => onSavePhone(l, v)} />;

export const POOL_COLUMNS = [
  { key: "name", label: "מרצה", sort: "name", first: "asc", min: 160, fr: 1.5, rank: 0, locked: true },
  { key: "phone", label: "טלפון", min: 104, rank: 1, cell: (r) => <PhoneCell {...r} /> },
  { key: "email", label: "אימייל", min: 160, fr: 1.2, rank: 5, cell: ({ lecturer: l }) => <ContactValue kind="email" value={l.email} name={l.name} /> },
  { key: "topics", label: "ערכים", min: 130, fr: 1, rank: 2, cell: ({ lecturer: l }) => <Short items={l.topics || []} sep=" · " className="text-[13.5px]" /> },
  { key: "done", label: "הרצאות שהתקיימו", head: "התקיימו", sort: "done", min: 118, rank: 3, cell: ({ lecturer: l, activity: s }) => l.lecturesDone > 0 && <span className="tabular-nums">{l.lecturesDone}<Sub>{s?.last && `אחרונה ${formatDate(s.last)}`}</Sub></span> },
  { key: "next", label: "ההרצאה הבאה", sort: "next", first: "asc", min: 116, rank: 4, cell: ({ activity: s }) => s?.next && <><NextDate>{formatDate(s.next)}</NextDate><Sub className="mt-0.5">{s.nextOrg}</Sub></> },
  { key: "pending", label: "ממתין לתשובה", sort: "pending", min: 108, rank: 6, off: true, cell: ({ activity: s }) => s?.pending > 0 && (s.pending === 1 ? "בקשה אחת" : `${s.pending} בקשות`) },
];

export default function LecturerPoolRow({ table, hasChanges, ...r }) {
  const { lecturer: l } = r;
  const photo = useSignedPhoto(l.profile_media_url);
  const regions = toLabels(REGIONS, l.regions);
  return (
    <Row template={table.template} size="lg">
      {table.visible.map((c) => (c.key !== "name" ? <Cell key={c.key}>{c.cell(r)}</Cell> : (
      <Cell key="name" className="flex items-center gap-3">
        <img src={photo || DEFAULT_LECTURER_LOGO} alt="" className="h-11 w-11 shrink-0 rounded-full border border-border bg-accent object-cover" />
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <RowLink to="/lecturers/$lecturerId" params={{ lecturerId: l.id }} className="text-[15px]">{l.name}</RowLink>
            {/* תגית רק לחריג: מי שלא פעיל, ומי שעדכן פרטים ועוד לא נצפה (הכניסה לכרטיס מורידה אותה). */}
            {l.stageKey !== "active" && l.stage && <StageBadge stage={l.stage} size="sm" />}
            {hasChanges && <span className="whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">פרטים עודכנו</span>}
          </div>
          {regions.length > 0 && <Short items={regions} sep=", " className="text-[13px] text-muted-foreground" />}
          {table.squeezed("phone") && l.phone && <PhoneCell {...r} />}
        </div>
      </Cell>
      )))}
    </Row>
  );
}
