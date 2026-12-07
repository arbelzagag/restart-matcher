import { Sparkles, X } from "lucide-react";
import { BOARD_GROUPS } from "@/lib/board-groups";
import IconVariantHeader from "./IconVariantHeader";

// חמש דרכים לשלב את אותם אייקונים בכותרות הקטגוריות — להשוואה לפני בחירת כיוון.
const VARIANTS = [
  { key: "current", label: "המצב היום", hint: "עיגול קטן מעל הכותרת" },
  { key: "beside", label: "סמל גדול לצד השם", hint: "40px · ללא רקע · בצבע הקטגוריה" },
  { key: "watermark", label: "סמל כרקע עדין", hint: "108px · שקיפות 8% · חתוך בקצה" },
  { key: "badge", label: "תג צבעוני מלא", hint: "44px · ריבוע בצבע הקטגוריה · אייקון לבן" },
  { key: "inline", label: "סמל בגובה הכותרת", hint: "32px · טבעת דקה · בשורת הכותרת" },
];

export default function IconStyleShowcase({ countOf, onHide }) {
  return (
    <section className="mt-3 rounded-xl border border-board-line bg-card p-3">
      <header className="mb-2.5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <h2 className="text-[15px] font-bold leading-tight text-board-ink">דוגמאות לשילוב האייקונים</h2>
            <p className="text-[12.5px] leading-tight text-board-muted">
              אותם אייקונים ואותם צבעים — רק האופן שבו הם משתלבים בכותרת
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onHide}
          aria-label="הסתרת הדוגמאות"
          className="rounded-md p-1 text-board-muted transition-colors hover:bg-board-page hover:text-board-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex flex-col gap-2">
        {VARIANTS.map((v) => (
          <div key={v.key} className="grid grid-cols-[132px_repeat(3,minmax(0,1fr))] items-center gap-2">
            <div className="pe-1">
              <p className="text-[13px] font-bold leading-tight text-board-ink">{v.label}</p>
              <p className="text-[11.5px] leading-tight text-board-muted">{v.hint}</p>
            </div>
            {BOARD_GROUPS.map((g) => (
              <IconVariantHeader key={g.key} group={g} variant={v.key} count={countOf(g)} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}