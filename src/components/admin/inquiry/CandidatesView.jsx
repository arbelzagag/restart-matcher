import { useState } from "react";
import { ChevronDown, MoreVertical, Search, UserCheck } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { textMatch } from "@/lib/text-match";
import { cn } from "@/lib/utils";
import LecturerPickRow from "./LecturerPickRow";
import LecturerSendBar from "./LecturerSendBar";
import CandidateColumns from "./CandidateColumns";
import { PICK_LIST } from "./pick-grid";

const matches = (l, t) => !t || textMatch(l.name, t) || (l.topics || []).some((x) => textMatch(x, t));

// לשונית בחירת המרצים: המועמדים המרכזיים, חיפוש ושאר המאגר — תחת שורת כותרות אחת — וסרגל השליחה.
// בחירה אינה שולחת דבר; שליחה רק מהסרגל, ורק למי שאין לו בקשה פעילה.
export default function CandidatesView({ featured, pool, selected, toggle, byId, liveIds, more, onSend, canSend, blockers, override, busy, onDirect }) {
  const [q, setQ] = useState("");
  // כשכל המועמדים המובילים כבר קיבלו בקשה — שאר המאגר פתוח מיד, כדי שהלשונית לא תיראה ריקה.
  const [showAll, setShowAll] = useState(() => !featured.length);
  const t = q.trim();
  const shownFeatured = featured.filter((r) => matches(r.lecturer, t));
  const shownPool = pool.filter((r) => matches(r.lecturer, t));
  const chosen = selected.map((id) => byId.get(id)).filter(Boolean);
  const pickRow = (r) => (
    <LecturerPickRow
      key={r.lecturer.id}
      lecturer={r.lecturer}
      rank={r}
      source={r.source}
      selected={selected.includes(r.lecturer.id)}
      onToggle={() => toggle(r.lecturer.id)}
      menuSpace={!!onDirect}
    />
  );
  // ⋯ בקצה כל כרטיס — ״שיבוץ ישיר״ למרצה שניר כבר דיבר איתו (בלי לשלוח בקשת זמינות).
  const row = (r) => (onDirect ? (
    <div key={r.lecturer.id} className="relative">
      {pickRow(r)}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={!!busy}
            title="פעולות נוספות"
            aria-label={`פעולות נוספות ל${r.lecturer.name}`}
            className="absolute end-1.5 top-1/2 grid h-9 w-8 -translate-y-1/2 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40"
          >
            <MoreVertical className="h-[18px] w-[18px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" dir="rtl" className="w-60">
          <DropdownMenuItem onSelect={() => onDirect(r.lecturer.id)} className="gap-2 text-[13px] font-semibold">
            <UserCheck className="h-4 w-4" />
            <span>
              שיבוץ ישיר
              <span className="block text-[11.5px] font-normal text-muted-foreground">הזמינות כבר תואמה בשיחה, בלי בקשה</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ) : pickRow(r));

  return (
    <>
      <CandidateColumns />
      <div className={cn(PICK_LIST, "space-y-1.5 py-1")}>
        {shownFeatured.map(row)}
        {!shownFeatured.length && (
          <p className="py-1.5 text-[13px] text-muted-foreground">
            {t
              ? "אין התאמה בין המועמדים המובילים"
              : more
              ? "המועמדים המובילים כבר קיבלו בקשת זמינות — אפשר לבחור מרצים נוספים משאר המאגר"
              : "כל המועמדים הרלוונטיים כבר קיבלו בקשת זמינות"}
          </p>
        )}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="חיפוש מרצה לפי שם או נושא בכל המאגר"
          className="w-full border-0 border-b border-border bg-transparent py-2 pr-7 text-[14px] placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:outline-none"
        />
      </div>

      {!t && pool.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="flex items-center gap-1.5 text-[13px] font-semibold text-board-match transition-opacity hover:opacity-75"
        >
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? "rotate-180" : ""}`} />
          {showAll ? "הסתרת שאר מאגר המרצים" : `שאר מאגר המרצים (${pool.length})`}
        </button>
      )}

      {(showAll || !!t) && (
        <div className={cn(PICK_LIST, "max-h-[360px] space-y-1.5 overscroll-contain py-1")}>
          {shownPool.map(row)}
          {!shownPool.length && <p className="px-2 py-4 text-[13px] text-muted-foreground">לא נמצאו מרצים מתאימים</p>}
        </div>
      )}

      <LecturerSendBar
        chosen={chosen}
        sentIds={liveIds}
        onRemove={toggle}
        onSend={onSend}
        canSend={canSend}
        blockers={blockers}
        override={override}
        busy={busy}
      />
    </>
  );
}