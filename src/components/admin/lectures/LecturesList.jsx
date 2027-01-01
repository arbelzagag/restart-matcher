import { groupByMonth } from "@/lib/lectures";
import LectureRow from "./LectureRow";

// עמוד אחד מהשרת, כבר ממוין לפי מועד ההרצאה, מקובץ לפי חודש.
// מבנה כותרות (h3) ורשימות (ul) לקוראי מסך.
// noun — מה סופרים בכותרת החודש: הרצאות, או פניות (ב״לא יצאו לפועל״).
// reason / onReason — הסיבה שמסננים לפיה, ולחיצה על סיבה בשורה (ב״לא יצאו לפועל״).
// completedView — רשימת ״הושלמו״: כל שורה עם ״שולם״ וכפתור ״החזרה ללוח״.
export default function LecturesList({ items, reason, onReason, nameOf, today, onOpen, noun = { one: "הרצאה", many: "הרצאות" }, completedView = false }) {
  return (
    <div className="flex flex-col gap-4">
      {groupByMonth(items).map((g, i) => (
        <section key={`${g.key || "none"}-${i}`} aria-label={g.label}>
          <h3 className="mb-1.5 flex items-center gap-2 px-0.5 text-[13.5px] font-semibold text-board-muted">
            <span className="text-board-ink">{g.label}</span>
            <span className="tabular-nums">· {g.items.length === 1 ? `${noun.one} אחת` : `${g.items.length} ${noun.many}`} בעמוד</span>
            <span aria-hidden="true" className="h-px flex-1 bg-board-line" />
          </h3>
          <ul className="flex flex-col gap-2">
            {g.items.map((l) => (
              <li key={l.id}>
                <LectureRow l={l} lecturerName={nameOf(l.lecturer)} today={today} onOpen={onOpen} reason={reason} onReason={onReason} completedView={completedView} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}