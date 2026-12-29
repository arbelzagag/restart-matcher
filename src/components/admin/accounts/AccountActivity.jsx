// פעילות אחרונה: התיעוד מכל הפניות של הלקוח, מהחדש לישן. לחיצה על שורה פותחת את הפנייה.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Phone, StickyNote } from "lucide-react";
import { LinesSkeleton } from "@/components/Rows";
import InquiryNumber from "@/components/admin/InquiryNumber";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { listAccountActivities } from "@/lib/activity-fns";
import { ACTIVITY_TYPES, labelOf } from "@/lib/customer-activity";
import { fmtDateTime } from "@/lib/treatment-history";
import SideCard from "./SideCard";

const FIRST = 5;
const ICONS = { phone: Phone, email: Mail, internal_note: StickyNote };

export default function AccountActivity({ accountId }) {
  const listFn = useServerFn(listAccountActivities);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["account-activities", accountId], queryFn: () => listFn({ data: { accountId } }) });
  const [all, setAll] = useState(false);
  const rows = data?.activities || [];
  const shown = all ? rows : rows.slice(0, FIRST);
  return (
    <SideCard
      id="account-activity"
      title="פעילות אחרונה"
      bodyClass={rows.length ? "pb-1" : undefined}
      action={rows.length > FIRST && (
        <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="-me-2 h-8 rounded-lg px-2 text-[13px] font-medium text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{all ? "הצגת האחרונות" : `לכל הפעילות (${rows.length})`}</button>
      )}
    >
      {isLoading ? <LinesSkeleton lines={3} /> : isError ? (
        <p className="text-[13.5px] text-muted-foreground">הפעילות לא נטענה. <button type="button" onClick={() => refetch()} className="font-medium text-primary hover:underline">ניסיון נוסף</button></p>
      ) : !rows.length ? (
        <p className="text-[13.5px] text-muted-foreground">עדיין אין תיעוד. מה שמתעדים בפניות של הלקוח מופיע כאן</p>
      ) : (
        <ul>
          {shown.map((a) => {
            const Icon = ICONS[a.activity_type];
            return (
              <li key={a.id} className="border-t border-border/70 first:border-t-0">
                <Link to="/inquiries/$id" params={{ id: a.opportunityId }} search={{ from: "account" }} title={[a.author_name, fmtDateTime(a.created_date)].filter(Boolean).join(" · ")}
                  className="flex min-h-12 items-center gap-3 px-4 py-2 text-[14px] text-foreground transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 md:px-5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-primary" title={labelOf(ACTIVITY_TYPES, a.activity_type)}>
                    {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" /> : <WhatsAppIcon size={14} />}
                    <span className="sr-only">{labelOf(ACTIVITY_TYPES, a.activity_type)}</span>
                  </span>
                  <span className="line-clamp-2 min-w-0 flex-1 break-words">{a.summary}</span>
                  <span className="flex shrink-0 gap-x-2 text-[12.5px] tabular-nums text-muted-foreground max-sm:flex-col max-sm:items-end"><InquiryNumber number={a.number} /><span>{fmtDateTime(a.created_date).split(" · ")[0]}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SideCard>
  );
}
