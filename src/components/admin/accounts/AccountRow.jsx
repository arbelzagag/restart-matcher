// שורת לקוח. העמודות נבחרות בכפתור ״עמודות״ (lib/table-columns.js), ומה שאין — נשאר ריק.
import { Cell, Row, RowLink, Sub } from "@/components/Rows";
import ContactValue from "@/components/ContactValue";
import StageLabel, { NextDate } from "@/components/StageLabel";
import NotePeek from "./NotePeek";
import { accountNoteOf } from "@/lib/account-note";
import { labelOf } from "@/lib/enum-labels";
import { formatDate } from "@/lib/lecturer-format";

export const activeText = (n) => (n === 1 ? "פנייה אחת" : `${n} פניות`);
export const kindOf = (a) => labelOf("account_category", a.account_category) || (a.customer_type === "individual" ? labelOf("customer_type", "individual") : "");
const personOf = ({ account: a, contact }) => (contact?.full_name && contact.full_name !== a.account_name ? contact.full_name : "");
const Contact = ({ kind, r }) => (
  <ContactValue kind={kind} value={r.contact?.[kind] || r.account[kind]} name={personOf(r) || r.account.account_name} onSave={(v) => r.onSaveContact(r.account, r.contact, { [kind]: v })} />
);

export const ACCOUNT_COLUMNS = [
  { key: "name", label: "לקוח", sort: "name", first: "asc", min: 132, fr: 1.5, rank: 0, locked: true },
  { key: "person", label: "איש קשר", min: 104, fr: 0.8, rank: 5, cell: (r) => <span className="block truncate">{personOf(r)}</span> },
  { key: "phone", label: "טלפון", min: 104, rank: 1, cell: (r) => <Contact kind="phone" r={r} /> },
  { key: "email", label: "אימייל", min: 150, fr: 1.1, rank: 4, cell: (r) => <Contact kind="email" r={r} /> },
  { key: "active", label: "בטיפול עכשיו", sort: "active", min: 158, rank: 2, cell: ({ summary: s }) => s.active > 0 && <>{s.stage && <StageLabel status={s.stage.status} />}<Sub className="ps-3.5">{activeText(s.active)}</Sub></> },
  { key: "note", label: "על הלקוח", min: 160, fr: 1.2, rank: 7, off: true, cell: ({ account: a }) => <span className="line-clamp-2 text-[13px] text-muted-foreground" title={accountNoteOf(a) || undefined}>{accountNoteOf(a)}</span> },
  { key: "address", label: "כתובת", min: 140, fr: 1, rank: 8, off: true, cell: ({ account: a }) => <span className="line-clamp-2 text-[13px]">{a.address}</span> },
  { key: "industry", label: "תחום עיסוק", min: 130, fr: 0.9, rank: 9, off: true, cell: ({ account: a }) => <span className="line-clamp-2 text-[13px]">{(Array.isArray(a.industry) ? a.industry : []).map((v) => labelOf("industry", v)).filter(Boolean).join(" · ")}</span> },
  { key: "completed", label: "הרצאות שהתקיימו", head: "התקיימו", sort: "completed", min: 118, rank: 6, cell: ({ summary: s }) => s.completed > 0 && <span className="tabular-nums">{s.completed}<Sub>{s.last && `אחרונה ${formatDate(s.last)}`}</Sub></span> },
  { key: "next", label: "ההרצאה הבאה", sort: "next", first: "asc", min: 108, rank: 3, cell: ({ summary: s }) => s.next && <NextDate>{formatDate(s.next)}</NextDate> },
];

export default function AccountRow({ table, ...r }) {
  const { account: a, summary: s } = r;
  const note = accountNoteOf(a);
  const shows = (key) => table.visible.some((c) => c.key === key);
  return (
    <Row template={table.template} size="lg">
      {table.visible.map((c) => (c.key === "name" ? (
        <Cell key="name">
          <div className="flex min-w-0 items-center gap-1">
            <RowLink to="/accounts/$accountId" params={{ accountId: a.id }} className="text-[15px]">{a.account_name}</RowLink>
            {note && !shows("note") && <NotePeek note={note} name={a.account_name} />}
          </div>
          <Sub>{kindOf(a)}</Sub>
          {s.active > 0 && !shows("active") && <Sub>{activeText(s.active)}{s.stage && ` · ${s.stage.label}`}</Sub>}
          {table.squeezed("phone") && (r.contact?.phone || a.phone) && <Contact kind="phone" r={r} />}
        </Cell>
      ) : <Cell key={c.key}>{c.cell(r)}</Cell>))}
    </Row>
  );
}
