import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/reports";

const fmt = (day) => (day ? day.split("-").reverse().join("/") : "");

// הפניות שמאחורי מספר בדוח. כל שורה מובילה לעמוד הפנייה.
export default function DrillSheet({ drill, onClose }) {
  const rows = drill?.rows || [];
  if (drill?.lecturers) return <AnswerSheet drill={drill} onClose={onClose} />;
  return (
    <Sheet open={!!drill} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[480px]">
        <SheetHeader className="border-b border-border p-5 text-right">
          <SheetTitle className="text-[20px]">{drill?.title}</SheetTitle>
          <SheetDescription>{rows.length ? `${rows.length} פניות · ${drill?.subtitle || ""}` : "אין פניות להצגה"}</SheetDescription>
        </SheetHeader>
        <ul className="flex-1 divide-y divide-border overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id}>
              <Link to="/inquiries/$id" params={{ id: r.id }} className="flex flex-col gap-0.5 px-5 py-3 hover:bg-muted/60">
                <span className="flex justify-between gap-3">
                  <span className="font-bold">{r.org || r.title || "ללא שם"}</span>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{fmt(r.lectureDay || r.createdDay)}</span>
                </span>
                <span className="text-[14px] text-muted-foreground">
                  {[r.title && r.title !== r.org ? r.title : "", r.lecturer, r.status, r.amount ? formatMoney(r.amount) : ""].filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

// תשובות של מרצים: המרצה קודם (כמה פניות), ומתחתיו הפניות — מה ענה, מתי ההרצאה, ולמה לא יכול/ה.
function AnswerSheet({ drill, onClose }) {
  const people = drill.lecturers;
  const total = people.reduce((t, L) => t + L.items.length, 0);
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[480px]">
        <SheetHeader className="border-b border-border p-5 text-right">
          <SheetTitle className="text-[20px]">{drill.title}</SheetTitle>
          <SheetDescription>{total ? `${people.length === 1 ? "מרצה אחד" : `${people.length} מרצים`} · ${total === 1 ? "פנייה אחת" : `${total} פניות`} · ${drill.subtitle || ""}` : "אין תשובות להצגה"}</SheetDescription>
        </SheetHeader>
        <ul className="flex-1 divide-y divide-border overflow-y-auto">
          {people.map((L) => (
            <li key={L.lecturerId} className="px-5 py-3">
              <details open={people.length <= 3 || L.items.length === 1}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span className="text-[16px] font-bold">{L.name}</span>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{L.items.length === 1 ? L.items[0].answer : `${L.items.length} פניות ▾`}</span>
                </summary>
                <ul className="mt-1.5 flex flex-col gap-1">
                  {L.items.map((r) => (
                    <li key={r.key}>
                      <Link to="/inquiries/$id" params={{ id: r.oppId }} className="block rounded-lg px-2 py-1.5 hover:bg-muted/60">
                        <span className="flex justify-between gap-3 text-[14px]">
                          <span>{[r.org, r.title && r.title !== r.org ? r.title : ""].filter(Boolean).join(", ") || "פנייה ללא שם"}</span>
                          <span className="shrink-0 text-muted-foreground">{fmt(r.day)}</span>
                        </span>
                        <span className="block text-[13px] text-muted-foreground">{[L.items.length > 1 ? r.answer : "", r.reason ? `סיבה: ${r.reason}` : ""].filter(Boolean).join(" · ")}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
