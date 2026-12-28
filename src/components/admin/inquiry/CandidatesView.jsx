import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { textMatch } from "@/lib/text-match";
import { cn } from "@/lib/utils";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { Block } from "./lecturer-blocks";
import LecturerPickRow from "./LecturerPickRow";
import LecturerSendBar from "./LecturerSendBar";
import LecturerThumb from "./LecturerThumb";

const TH = "text-[12px] font-semibold text-muted-foreground";
const matches = (l, t) => !t || textMatch(l.name, t) || (l.topics || []).some((x) => textMatch(x, t));

// בחירת מרצים: משפט אחד, בלוק ״הלקוח ביקש״, בלוק ״המלצת המערכת״, ושאר המאגר מקופל עם חיפוש.
// בחירה אינה שולחת דבר. בשלב 2 שולחים מהכפתור שבסרגל השלבים; במצבים שבהם הוא לא שולח — הכפתור כאן (LecturerSendBar).
export default function CandidatesView({ featured, pool, selected, toggle, byId, liveIds, more, stageNum, valueNames = [], onlyPreferred, onSend, canSend, blockers, override, busy, onDirect }) {
  const [q, setQ] = useState("");
  // כשכל המומלצים כבר קיבלו בקשה — שאר המאגר פתוח מיד, כדי שהתצוגה לא תיראה ריקה.
  const [showAll, setShowAll] = useState(() => !featured.length);
  const t = q.trim();
  const open = showAll || !!t;
  const shown = featured.filter((r) => matches(r.lecturer, t));
  const shownPool = pool.filter((r) => matches(r.lecturer, t));
  const chosen = selected.map((id) => byId.get(id)).filter((l) => l && !liveIds.has(l.id));
  const row = (r) => (
    <LecturerPickRow key={r.lecturer.id} lecturer={r.lecturer} rank={r} selected={selected.includes(r.lecturer.id)} onToggle={() => toggle(r.lecturer.id)} onDirect={onDirect} busy={busy} />
  );
  const values = valueNames.length ? valueNames.join(" · ") : null;

  return (
    <>
      <p className="text-[15px] leading-normal text-foreground">
        {chosen.length > 0 && (
          <>
            <b className="text-primary">{chosen.length === 1 ? "נבחר מרצה אחד" : `${chosen.length} נבחרו`}</b> · {chosen.map((l) => l.name).join(", ")}
            <br />
          </>
        )}
        {values ? <>הלקוח ביקש את הערכים: <b>{values}</b></> : <span className="text-muted-foreground">עוד לא נבחרו ערכים ללקוח. אחרי שבוחרים, ההמלצות מתעדכנות לפיהם.</span>}
      </p>

      <div className="lec-row lec-pick !py-0" aria-hidden="true">
        <span />
        <span className={TH}>מרצה</span>
        <span className={`${TH} text-center`}>ערכים</span>
        <span className={`${TH} text-center`} title={`הרצאות שהתקיימו ב־${MEASUREMENT_MONTHS} החודשים האחרונים`}>הרצאות</span>
      </div>

      {["customer", "system"].map((source) => {
        const items = shown.filter((r) => r.source === source);
        if (!items.length) return null;
        const extra = source === "customer" && onlyPreferred ? <span className="text-[12.5px] font-semibold text-[#8a5a12]">בלבד, בלי חלופות</span> : null;
        return <Block key={source} kind={source} count={items.length} extra={extra}>{items.map(row)}</Block>;
      })}
      {!featured.length && (
        <p className="text-[13px] text-muted-foreground">
          {more ? "המומלצים כבר קיבלו בקשת זמינות. אפשר לבחור מרצים נוספים משאר המאגר." : "אין כרגע מומלצים. אפשר לבחור משאר המאגר."}
        </p>
      )}

      <section aria-label="שאר המאגר" className="rounded-[14px] border border-border/70">
        <div className="flex items-center gap-2.5 px-4 py-2">
          <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={open} className="flex shrink-0 items-center gap-2 text-[14px] font-semibold text-foreground hover:text-primary">
            <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
            שאר המאגר <span className="text-[12.5px] font-normal tabular-nums text-muted-foreground">{pool.length}</span>
          </button>
          {!open && (
            <span className="ms-1 flex shrink-0" aria-hidden="true">
              {pool.slice(0, 4).map((r) => <span key={r.lecturer.id} className="-ms-1.5"><LecturerThumb lecturer={r.lecturer} size="face" /></span>)}
            </span>
          )}
          <label className="relative ms-1 min-w-0 flex-1">
            <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="חיפוש מרצה לפי שם או נושא"
              placeholder="חיפוש לפי שם או נושא…"
              className="w-full border-0 border-b border-border bg-transparent py-1 pr-6 text-[13.5px] placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </label>
        </div>
        {open && (
          <div className="max-h-[360px] divide-y divide-border/60 overflow-y-auto overscroll-contain border-t border-border/60">
            {shownPool.map(row)}
            {!shownPool.length && <p className="px-4 py-3 text-[13px] text-muted-foreground">{t && shown.length ? "אין תוצאות נוספות בשאר המאגר" : "לא נמצאו מרצים מתאימים"}</p>}
          </div>
        )}
      </section>

      <LecturerSendBar chosen={chosen} stageNum={stageNum} more={more} onSend={onSend} canSend={canSend} blockers={blockers} override={override} busy={busy} />
    </>
  );
}
