import { LECTURE_KINDS, groupByMonth } from "@/lib/lectures";
import { cn } from "@/lib/utils";
import LectureRow from "./LectureRow";

// רשימת ההרצאות. ב״הכל״ — שני חלקים: מתוכננות (הקרובה קודם) ואחריהן התקיימו (האחרונה קודם);
// בכל חלק קבוצות לפי חודש. במסנן מצב אחד — רק החלק שלו. מבנה כותרות (h2 / h3) ורשימות (ul) לקוראי מסך.
export default function LecturesList({ planned, held, status, nameOf, today, onOpen }) {
  const sections = [
    { key: "planned", title: "מתוכננות", items: planned },
    { key: "held", title: "התקיימו", items: held },
  ].filter((s) => (status === "all" ? s.items.length > 0 : s.key === status));

  return (
    <div className="flex flex-col gap-6">
      {sections.map((s) => {
        const kind = LECTURE_KINDS[s.key];
        const Icon = kind.icon;
        return (
          <section key={s.key} aria-labelledby={`lectures-${s.key}`}>
            <h2
              id={`lectures-${s.key}`}
              className={cn("flex items-center gap-2 text-[17px] font-bold text-board-ink", status !== "all" && "sr-only")}
            >
              <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border", kind.chip)}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {s.title}
              <span className="text-[13px] font-semibold tabular-nums text-board-muted">{s.items.length}</span>
            </h2>
            <div className={cn("flex flex-col gap-4", status === "all" && "mt-2.5")}>
              {groupByMonth(s.items).map((g) => (
                <div key={g.key || "none"}>
                  <h3 className="mb-1.5 flex items-center gap-2 px-0.5 text-[13.5px] font-semibold text-board-muted">
                    <span className="text-board-ink">{g.label}</span>
                    <span className="tabular-nums">· {g.items.length === 1 ? "הרצאה אחת" : `${g.items.length} הרצאות`}</span>
                    <span aria-hidden="true" className="h-px flex-1 bg-board-line" />
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {g.items.map((l) => (
                      <li key={l.id}>
                        <LectureRow l={l} lecturerName={nameOf(l.lecturer)} today={today} onOpen={onOpen} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
