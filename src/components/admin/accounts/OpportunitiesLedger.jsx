// הפניות של הלקוח בשלוש קבוצות: בטיפול עכשיו, הרצאות שהתקיימו, ומה שנסגר — עם שמות השלבים והצבעים של הלוח.
import { useMemo, useState } from "react";
import { ABOVE_ROW, Cell, Row, RowLink } from "@/components/Rows";
import StageLabel from "@/components/StageLabel";
import InquiryNumber from "@/components/admin/InquiryNumber";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { dayOf } from "@/lib/account-summary";
import { boardOf } from "@/lib/board";
import { formatDate } from "@/lib/lecturer-format";
import { useSignedPhoto } from "@/lib/lecturer-photo";
import SideCard from "./SideCard";

const FIRST = 5;
const COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(90px,0.7fr)_minmax(0,1.3fr)_100px_minmax(0,1.1fr)_16px]";
// בטיפול — הקרוב קודם, ובלי מועד בסוף. השאר — מהחדש לישן.
const GROUPS = [
  { key: "open", label: "בטיפול עכשיו", sort: (a, b) => (a.date || "9999").localeCompare(b.date || "9999") },
  { key: "done", label: "הרצאות שהתקיימו", sort: (a, b) => b.date.localeCompare(a.date) },
  { key: "closed", label: "נסגרו", sort: () => 0 },
];

// איך הפנייה נסגרה.
function closedLabel(o) {
  if (o.operational_status === "not_held") return "לא התקיימה";
  return o.sales_status === "future_opportunity" ? "לחזור מאוחר יותר" : "בוטלה";
}

export function OpportunitiesLedger({ opportunities, lecturers }) {
  const groups = useMemo(() => {
    const byId = new Map(lecturers.map((l) => [l.id, l]));
    const rows = opportunities.map((o) => {
      const { boardState, stage } = boardOf(o);
      return {
        id: o.id, number: o.inquiry_number, date: dayOf(o), stage,
        group: boardState === "open" || boardState === "done" ? boardState : "closed",
        closed: boardState === "closed" ? closedLabel(o) : "",
        contactReview: o.contact_review_needed === true,
        lecturer: byId.get(o.assigned_lecturer_id),
      };
    });
    return GROUPS.map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.key).sort(g.sort) })).filter((g) => g.rows.length);
  }, [opportunities, lecturers]);

  return (
    <SideCard id="account-inquiries" title="פניות והרצאות" bodyClass={groups.length ? "" : undefined}>
      {!groups.length ? <p className="text-[13.5px] text-muted-foreground">עדיין אין פניות ללקוח הזה</p> : (
        <div role="table" aria-labelledby="account-inquiries">
          <div role="row" className="sr-only">{["פנייה", "שלב", "מועד", "מרצה", "פתיחה"].map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
          {groups.map((g) => <Group key={g.key} group={g} />)}
        </div>
      )}
    </SideCard>
  );
}

function Group({ group: { label, rows } }) {
  const [all, setAll] = useState(false);
  return (
    <div role="rowgroup" aria-label={label}>
      <div role="row" className="flex min-h-9 items-center justify-between border-t border-border/70 bg-muted/45 px-4 md:px-5">
        <h3 role="cell" className="text-[13px] font-semibold text-foreground">{label} · <span className="tabular-nums">{rows.length}</span></h3>
        {rows.length > FIRST && <span role="cell"><button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="h-8 rounded px-1 text-[12.5px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{all ? "הצגת פחות" : "הצגת הכול"}</button></span>}
      </div>
      {(all ? rows : rows.slice(0, FIRST)).map((r) => <LedgerRow key={r.id} r={r} />)}
    </div>
  );
}

function LedgerRow({ r }) {
  const photo = useSignedPhoto(r.lecturer?.profile_media_url);
  const name = r.lecturer?.full_name;
  return (
    <Row cols={COLS}>
      <Cell className="flex flex-wrap items-center gap-x-2">
        <RowLink to="/inquiries/$id" params={{ id: r.id }} search={{ from: "account" }}>{r.number ? <InquiryNumber number={r.number} /> : "פנייה"}</RowLink>
        {r.contactReview && <span className="whitespace-nowrap rounded-full bg-[#fdf1d6] px-2 py-0.5 text-[11.5px] font-semibold text-[#7a5200]">לבדוק איש קשר</span>}
        <span className="w-full truncate text-[12.5px] text-muted-foreground md:hidden">{r.stage ? <StageLabel status={r.stage} /> : r.closed}{name}</span>
      </Cell>
      <Cell className="max-md:hidden">{r.stage ? <StageLabel status={r.stage} /> : <span className="text-muted-foreground">{r.closed}</span>}</Cell>
      <Cell className="whitespace-nowrap tabular-nums">{r.date && formatDate(r.date)}</Cell>
      <Cell className="max-md:hidden">
        {name && <LecturerLink lecturerId={r.lecturer.id} title={`לכרטיס של ${name}`} className={`${ABOVE_ROW} inline-flex max-w-full items-center gap-2.5`}><LecturerAvatar name={name} photoUrl={photo} size="sm" /><span className="truncate">{name}</span></LecturerLink>}
      </Cell>
    </Row>
  );
}

export default OpportunitiesLedger;
