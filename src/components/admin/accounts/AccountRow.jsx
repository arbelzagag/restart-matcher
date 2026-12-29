// שורת לקוח: הפרט המשני (קטגוריה, שלב, הרצאה אחרונה) בשורה קטנה מתחת לעיקר. מה שאין — נשאר ריק.
import { ABOVE_ROW, Cell, Row, RowLink, Sub } from "@/components/Rows";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { labelOf } from "@/lib/enum-labels";
import { formatDate } from "@/lib/lecturer-format";
import { normalizePhone } from "@/lib/summons";

export const ACCOUNT_COLS = "grid-cols-[minmax(0,1fr)_72px_16px] md:grid-cols-[minmax(0,1fr)_150px_132px_92px_72px_16px] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_156px_140px_104px_72px_16px]";
export const ACCOUNT_HEAD = [
  { label: "לקוח", sort: "name", first: "asc" },
  { label: "איש קשר", className: "max-lg:hidden" },
  { label: "בטיפול עכשיו", sort: "active" },
  { label: "הרצאות שהתקיימו", sort: "completed", className: "max-md:hidden" },
  { label: "ההרצאה הבאה", sort: "next", first: "asc", className: "max-md:hidden" },
  { label: "קשר" },
  "",
];

const activeText = (n) => (n === 1 ? "פנייה אחת" : `${n} פניות`);

export default function AccountRow({ account: a, stats, stage, last, next, contact }) {
  const kind = labelOf("account_category", a.account_category) || (a.customer_type === "individual" ? labelOf("customer_type", "individual") : "");
  const person = contact?.full_name && contact.full_name !== a.account_name ? contact.full_name : "";
  const phone = contact?.phone || a.phone;
  return (
    <Row cols={ACCOUNT_COLS} size="lg">
      <Cell>
        <RowLink to="/accounts/$accountId" params={{ accountId: a.id }} className="text-[15px]">{a.account_name}</RowLink>
        <Sub>{kind}</Sub>
        {stats.active > 0 && <Sub className="md:hidden">{activeText(stats.active)}{stage && ` · ${stage}`}</Sub>}
      </Cell>
      <Cell className="truncate max-lg:hidden">{person}</Cell>
      <Cell className="max-md:hidden">
        {stats.active > 0 && <><span className="font-semibold">{activeText(stats.active)}</span><Sub>{stage}</Sub></>}
      </Cell>
      <Cell className="tabular-nums max-md:hidden">
        {stats.completed > 0 && <>{stats.completed}<Sub>{last && `אחרונה ${formatDate(last)}`}</Sub></>}
      </Cell>
      <Cell className="whitespace-nowrap tabular-nums max-md:hidden">{next && formatDate(next)}</Cell>
      <Cell>{normalizePhone(phone) && <div className={`${ABOVE_ROW} w-fit`}><LecturerContactButtons phone={phone} name={person || a.account_name} /></div>}</Cell>
    </Row>
  );
}
