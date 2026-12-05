import { useMemo, useState } from "react";
import { Search, ChevronDown, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { recommendLecturers } from "@/lib/live-data";
import { textMatch } from "@/lib/text-match";
import { rankLecturers, ELIGIBLE_STAGES, MAX_CANDIDATES, MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import LecturerPickRow from "./LecturerPickRow";
import LecturerSendBar from "./LecturerSendBar";

const matches = (l, t) => !t || textMatch(l.name, t) || (l.topics || []).some((x) => textMatch(x, t));

// בחירה מרוכזת: רשימה אחת עם סימון מקור לכל מרצה, חיפוש, הצגת כל המאגר וסיכום שליחה.
export default function LecturerSection({ opportunity, topic, selected, toggle, onSend, onWhatsApp, onCancelInvite, canSend, missingCount, busy, whatsapp, setWhatsapp, waMessage, setWaMessage, previewValues }) {
  const { lecturers } = useOpportunityStore();
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  // בקשה שבוטלה כבר לא נחשבת כנשלחה — המרצה חוזר להיות זמין לבחירה.
  const invited = useMemo(() => (opportunity?.invited || []).filter((r) => r.status !== "cancelled"), [opportunity]);
  const inviteOf = (id) => invited.find((r) => r.lecturerId === id && r.sendStatus !== "draft");
  const byId = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);

  // 3 מועמדים בחזית: מבוקשי הלקוח (עד 3) + השלמה בהמלצות המערכת עד 3.
  // מי שכבר קיבל בקשה ואינו מה-3 מוצג מתחתם. שאר המאגר — ברשימה נפתחת.
  const { featured, extra, pool } = useMemo(() => {
    const values = opportunity?.valueNames || [];
    const source = new Map();
    (opportunity?.preferred || []).forEach((id) => byId.get(id) && !source.has(id) && source.size < MAX_CANDIDATES && source.set(id, "ביקש הלקוח"));
    const missing = MAX_CANDIDATES - source.size;
    if (missing > 0) recommendLecturers(opportunity, MAX_CANDIDATES + source.size).filter((l) => !source.has(l.id)).slice(0, missing).forEach((l) => source.set(l.id, "מומלץ"));
    const items = rankLecturers([...source.keys()].map((id) => byId.get(id)), values).map((r) => ({ ...r, source: source.get(r.lecturer.id) }));
    const extraIds = invited.map((r) => r.lecturerId).filter((id, i, a) => byId.get(id) && !source.has(id) && a.indexOf(id) === i);
    const extraRows = rankLecturers(extraIds.map((id) => byId.get(id)), values).map((r) => ({ ...r, position: null, source: "נשלחה בקשה" }));
    const taken = new Set([...source.keys(), ...extraIds]);
    const rest = rankLecturers(lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey) && !taken.has(l.id)), values).map((r) => ({ ...r, position: null, source: null }));
    return { featured: items, extra: extraRows, pool: rest };
  }, [opportunity, byId, lecturers, invited]);

  const t = q.trim();
  const shownFeatured = [...featured, ...extra].filter((r) => matches(r.lecturer, t));
  const shownPool = pool.filter((r) => matches(r.lecturer, t));
  const poolOpen = showAll || !!t;
  const chosen = selected.map((id) => byId.get(id)).filter(Boolean);
  const row = (r) => <LecturerPickRow key={r.lecturer.id} lecturer={r.lecturer} rank={r} badge={r.source} selected={selected.includes(r.lecturer.id)} onToggle={() => toggle(r.lecturer.id)} invite={inviteOf(r.lecturer.id)} onCancelInvite={onCancelInvite} cancelBusy={!!busy} />;

  return (
    <section id="lecturers" className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-foreground">מרצים</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {(opportunity?.preferred || []).length ? "המרצים שהלקוח ביקש, והשלמה בהמלצות עד 3" : "3 המלצות לפי התאמה לערכי הלקוח"}
          </p>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary">
              <Info className="h-3.5 w-3.5" /> איך מדרגים?
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 text-[13px] leading-relaxed text-muted-foreground" dir="rtl">
            הדירוג לפי מספר הערכים המשותפים עם בחירת הלקוח, ובהתאמה זהה לפי פחות שיבוצים ב-{MEASUREMENT_MONTHS} החודשים האחרונים. מקור הבחירה, תאריך, מיקום וזמינות לא משפיעים על המיקום; הזמינות נבדקת בשלב התיאום. זו המלצה בלבד, וההחלטה שלך.
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-2.5">
        {shownFeatured.map(row)}
        {!shownFeatured.length && t && <p className="py-2 text-[13px] text-muted-foreground">אין התאמה בין המועמדים המובילים</p>}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="חיפוש מרצה לפי שם או נושא בכל המאגר"
          className="w-full border-0 border-b border-border bg-transparent py-3 pr-7 text-[15px] placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:outline-none"
        />
      </div>

      {!t && pool.length > 0 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="flex items-center gap-1.5 text-[14px] font-semibold text-primary transition-opacity hover:opacity-75">
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? "rotate-180" : ""}`} />
          {showAll ? "הסתרת שאר המאגר" : `שאר המאגר (${pool.length})`}
        </button>
      )}

      {poolOpen && (
        <div className="max-h-[360px] space-y-2 overflow-y-auto overscroll-contain rounded-2xl bg-muted/40 p-2.5">
          {shownPool.map(row)}
          {!shownPool.length && <p className="px-2 py-4 text-[13px] text-muted-foreground">לא נמצאו מרצים נוספים</p>}
        </div>
      )}

      <LecturerSendBar
        chosen={chosen}
        sentIds={new Set(invited.filter((r) => r.sendStatus !== "draft").map((r) => r.lecturerId))}
        onRemove={toggle}
        onSend={onSend}
        onWhatsApp={onWhatsApp}
        canSend={canSend}
        missingCount={missingCount}
        busy={busy}
        whatsapp={whatsapp}
        setWhatsapp={setWhatsapp}
        waMessage={waMessage}
        setWaMessage={setWaMessage}
        previewValues={{ ...previewValues, "שם_מרצה": chosen[0]?.name || "שם המרצה" }}
      />
    </section>
  );
}