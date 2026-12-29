// שורת לקוח ברשימת הלקוחות. מספר הפניות הפעילות מודגש רק כשיש כאלה; אפס וחסר — קו.
import { Cell, Row, RowLink } from "@/components/Rows";
import { formatDate } from "@/lib/lecturer-format";
import { cn } from "@/lib/utils";

export const ACCOUNT_COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(0,1fr)_110px_100px_130px_16px]";
export const ACCOUNT_HEAD = ["לקוח", "פניות פעילות", "התקיימו", "ההרצאה הבאה", ""];

export default function AccountRow({ account, stats, next }) {
  return (
    <Row cols={ACCOUNT_COLS}>
      <Cell>
        <RowLink to="/accounts/$accountId" params={{ accountId: account.id }}>{account.account_name}</RowLink>
        {stats.active > 0 && <span className="block text-[12.5px] text-muted-foreground md:hidden">{stats.active === 1 ? "פנייה פעילה אחת" : `${stats.active} פניות פעילות`}</span>}
      </Cell>
      <Cell className={cn("tabular-nums max-md:hidden", stats.active ? "font-bold" : "text-muted-foreground")}>{stats.active || "–"}</Cell>
      <Cell className="tabular-nums text-muted-foreground max-md:hidden">{stats.completed || "–"}</Cell>
      <Cell className={cn("whitespace-nowrap tabular-nums", !next && "text-muted-foreground max-md:invisible")}>{next ? formatDate(next) : "–"}</Cell>
    </Row>
  );
}
