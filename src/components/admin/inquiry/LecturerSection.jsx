import { useMemo } from "react";
import { Loader2, Send } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { recommendLecturers } from "@/lib/live-data";
import LecturerPickRow from "./LecturerPickRow";
import LecturerPoolDrawer from "./LecturerPoolDrawer";

const ELIGIBLE = ["ready", "lecturer", "senior_lecturer"];

function Block({ title, hint, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between pb-1">
        <h3 className="text-[14px] font-bold text-foreground">{title}</h3>
        {hint && <span className="text-[12px] text-muted-foreground">{hint}</span>}
      </div>
      <div className="divide-y divide-border/60 border-y border-border/60">{children}</div>
    </div>
  );
}

// בחירת מרצים: מה שהלקוח ביקש, 3 המלצות, ומאגר נסתר. שליחה מרוכזת אחת.
export default function LecturerSection({ opportunity, topic, selected, toggle, onSend, canSend, busy, whatsapp, setWhatsapp }) {
  const { lecturers } = useOpportunityStore();
  const invited = opportunity?.invited || [];
  const inviteOf = (id) => invited.find((r) => r.lecturerId === id && r.sendStatus !== "draft");
  const byId = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);
  const preferred = (opportunity?.preferred || []).map((id) => byId.get(id)).filter(Boolean);
  const taken = new Set([...preferred.map((l) => l.id), ...invited.map((r) => r.lecturerId)]);
  const recommended = recommendLecturers({ topic }, 6).filter((l) => !taken.has(l.id)).slice(0, 3);
  const others = invited.filter((r) => !preferred.some((l) => l.id === r.lecturerId)).map((r) => byId.get(r.lecturerId)).filter(Boolean);
  const pool = lecturers.filter((l) => ELIGIBLE.includes(l.stageKey)).sort((a, b) => a.name.localeCompare(b.name, "he"));
  const row = (l, badge) => <LecturerPickRow key={l.id} lecturer={l} badge={badge} selected={selected.includes(l.id)} onToggle={() => toggle(l.id)} invite={inviteOf(l.id)} />;

  return (
    <section id="lecturers" className="space-y-6">
      <div>
        <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">מרצים</h2>
        <p className="mt-1 text-[14px] text-muted-foreground">הדירוג לפי מספר ההרצאות שבוצעו — המלצה בלבד, ההחלטה שלך.</p>
      </div>
      {preferred.length > 0 && <Block title="המרצים שהלקוח ביקש" hint="מהטופס">{preferred.map((l) => row(l, "בקשת הלקוח"))}</Block>}
      {others.length > 0 && <Block title="בקשות שנשלחו">{others.map((l) => row(l))}</Block>}
      {recommended.length > 0 && <Block title="המלצת המערכת" hint="3 מרצים מתאימים">{recommended.map((l, i) => row(l, i === 0 ? "מומלץ" : null))}</Block>}
      <LecturerPoolDrawer pool={pool} selected={selected} toggle={toggle} inviteOf={inviteOf} />

      {selected.length > 0 && (
        <div className="rise-anim flex flex-wrap items-center gap-4 rounded-2xl bg-card px-5 py-4 shadow-[0_8px_30px_rgba(0,112,122,0.08)]">
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold text-foreground">נבחרו {selected.length} מרצים</div>
            <label className="mt-1 flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
              <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              לשלוח גם הודעת וואטסאפ קצרה שמחכה להם בקשה באפליקציה
            </label>
            {!canSend && <p className="mt-1 text-[12px] font-medium text-destructive/80">אפשר לשלוח אחרי שכל פרטי ההזמנה אושרו</p>}
          </div>
          <button type="button" onClick={onSend} disabled={!canSend || !!busy} className="btn-primary">
            {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            שליחת בקשות זמינות
          </button>
        </div>
      )}
    </section>
  );
}