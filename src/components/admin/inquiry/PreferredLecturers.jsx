import { CalendarClock, Check, Clock, Hand, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { responseGroupOf } from "@/lib/response-groups";
import { approvalValid } from "@/lib/approval-validity";
import LecturerLink from "./LecturerLink";

// האם המרצה שהלקוח ביקש כבר ענה — אייקון, צבע ומילים קצרות.
const STATUS = {
  none: { text: "טרם נשלחה בקשה", icon: Send, cls: "text-muted-foreground" },
  pending: { text: "אין תשובה עדיין", icon: Clock, cls: "text-signal-wait" },
  approved: { text: "זמינות אושרה", icon: Check, cls: "text-signal-ok" },
  outdated: { text: "אישור למועד קודם", icon: CalendarClock, cls: "text-signal-urgent" },
  interested: { text: "יש עניין, מועד פתוח", icon: Hand, cls: "text-[#4b3db0]" },
  alt: { text: "הוצע מועד חלופי", icon: CalendarClock, cls: "text-signal-alt" },
  declined: { text: "אין זמינות", icon: X, cls: "text-signal-declined" },
};

const statusOf = (r, opportunity) => {
  if (!r) return STATUS.none;
  const group = responseGroupOf(r);
  return group === "approved" && !approvalValid(r, opportunity) ? STATUS.outdated : STATUS[group];
};

// העדפות המרצים של הלקוח ומצב התשובה של כל אחד — תצוגה בלבד, בשורה אחת.
// isRemoved — מרצה שנמחק מהמערכת: מוצג בלי קישור, כדי שיהיה ברור שהלקוח ביקש מרצה שכבר לא קיים.
export default function PreferredLecturers({ preferred = [], invited = [], nameOf, opportunity, isRemoved = () => false }) {
  const requests = new Map(
    invited.filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").map((r) => [r.lecturerId, r])
  );
  if (!preferred.length) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {preferred.map((id) => {
        if (isRemoved(id)) {
          return (
            <span key={id} className="text-[12.5px] font-semibold text-muted-foreground line-through decoration-muted-foreground/60" title="המרצה נמחק מהמערכת">
              מרצה שנמחק מהמערכת
            </span>
          );
        }
        const { text, icon: Icon, cls } = statusOf(requests.get(id), opportunity || {});
        return (
          <span key={id} className="inline-flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <LecturerLink lecturerId={id} title={`לכרטיס של ${nameOf(id)}`}>{nameOf(id)}</LecturerLink>
            <span className={cn("inline-flex items-center gap-1 text-[12.5px] font-bold", cls)}>
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              {text}
            </span>
          </span>
        );
      })}
    </span>
  );
}