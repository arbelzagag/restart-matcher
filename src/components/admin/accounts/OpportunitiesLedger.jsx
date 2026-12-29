// הפניות של הלקוח — שורה לפנייה, עם אותם שמות שלבים כמו בלוח הראשי. לשוניות רק כשיש הרבה פניות.
import { useMemo, useState } from "react";
import PageTabs from "@/components/PageTabs";
import { ABOVE_ROW, Cell, Row, RowLink, Rows } from "@/components/Rows";
import InquiryNumber from "@/components/admin/InquiryNumber";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { boardOf } from "@/lib/board";
import { formatDate } from "@/lib/lecturer-format";
import { stageByStatus } from "@/lib/stages";
import { cn } from "@/lib/utils";

const TABS_FROM = 10;
const TABS = [
  { key: "all", label: "כל הפניות" },
  { key: "open", label: "בטיפול" },
  { key: "done", label: "התקיימו" },
  { key: "closed", label: "נסגרו" },
];
const COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(0,170px)_minmax(0,1fr)_130px_minmax(0,200px)_16px]";

// שם השלב, או איך הפנייה נסגרה.
function stageLabel(o, { boardState, stage }) {
  if (stage) return stageByStatus(stage).label;
  if (boardState !== "closed") return "–";
  if (o.operational_status === "not_held") return "לא התקיימה";
  return o.sales_status === "future_opportunity" ? "לחזור מאוחר יותר" : "בוטלה";
}

export function OpportunitiesLedger({ opportunities, lecturers }) {
  const [tab, setTab] = useState("all");

  const rows = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.full_name]));
    return opportunities.map((o) => {
      const board = boardOf(o);
      return {
        id: o.id,
        number: o.inquiry_number,
        date: String(o.confirmed_datetime || o.requested_date || "").slice(0, 10),
        contactReview: o.contact_review_needed === true,
        stage: stageLabel(o, board),
        boardState: board.boardState,
        lecturerId: o.assigned_lecturer_id,
        lecturerName: names.get(o.assigned_lecturer_id) || "",
      };
    });
  }, [opportunities, lecturers]);

  const tabs = TABS.map((t) => ({ ...t, count: t.key === "all" ? rows.length : rows.filter((r) => r.boardState === t.key).length }));
  const withTabs = rows.length >= TABS_FROM;
  const shown = !withTabs || tab === "all" ? rows : rows.filter((r) => r.boardState === tab);

  return (
    <section aria-label="פניות הלקוח">
      {withTabs && <PageTabs tabs={tabs} value={tab} onChange={setTab} label="סינון הפניות" className="mb-3" />}
      {!shown.length ? (
        <p className="rounded-xl border border-dashed border-border py-10 text-center text-[14px] text-muted-foreground">{rows.length ? "אין פניות בקטגוריה הזו" : "עדיין אין פניות ללקוח הזה"}</p>
      ) : (
        <Rows label="פניות הלקוח" cols={COLS} head={["פנייה", "שלב", "מועד", "מרצה", ""]}>
          {shown.map((r) => (
            <Row key={r.id} cols={COLS}>
              <Cell className="flex flex-wrap items-center gap-x-2">
                <RowLink to="/inquiries/$id" params={{ id: r.id }}>{r.number ? <InquiryNumber number={r.number} /> : "פנייה"}</RowLink>
                {r.contactReview && <span className="whitespace-nowrap rounded-full bg-[#fdf1d6] px-2 py-0.5 text-[11.5px] font-semibold text-[#7a5200]">לבדוק איש קשר</span>}
                <span className="w-full text-[12.5px] text-muted-foreground md:hidden">{[r.stage, r.lecturerName].filter(Boolean).join(" · ")}</span>
              </Cell>
              <Cell className="truncate max-md:hidden">{r.stage}</Cell>
              <Cell className={cn("whitespace-nowrap tabular-nums", !r.date && "text-muted-foreground")}>{r.date ? formatDate(r.date) : "–"}</Cell>
              <Cell className="truncate max-md:hidden">
                {r.lecturerName ? <LecturerLink lecturerId={r.lecturerId} title={`לכרטיס של ${r.lecturerName}`} className={ABOVE_ROW}>{r.lecturerName}</LecturerLink> : <span className="text-muted-foreground">–</span>}
              </Cell>
            </Row>
          ))}
        </Rows>
      )}
    </section>
  );
}

export default OpportunitiesLedger;
