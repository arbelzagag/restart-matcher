import { cn } from "@/lib/utils";

// שפת הצבע של אזור המרצים — צבע אחד לכל מצב, בפס שבצד, בכותרת ובתג הקטן על התמונה.
// ✓ ירוק = אישרו · ↔ כחול = מועד אחר · ? צהוב = מעוניינים · ◷ אפור = ממתינים · ✕ אדום רך = לא זמינים.
export const BLOCKS = {
  approved: { title: "אישרו", icon: "✓", fg: "#166534", bg: "#f5faf6", solid: "#3f8f5a" },
  alt: { title: "הציעו מועד אחר", icon: "↔", fg: "#1e3a8a", bg: "#f5f8fc", solid: "#4f6fa8" },
  interested: { title: "מעוניינים · עוד אין מועד", icon: "?", fg: "#7a4a0b", bg: "#fbf8f1", solid: "#a0752a" },
  pending: { title: "ממתינים לתשובה", icon: "◷", fg: "#475569", bg: "#f7f8fa", solid: "#76818f" },
  declined: { title: "לא זמינים", icon: "✕", fg: "#9b2c2c", bg: "#fbf5f5", solid: "#b85c5c" },
  customer: { title: "הלקוח ביקש", icon: "★", fg: "#8a5a12", bg: "#fbf8f1", solid: "#a0752a" },
  system: { title: "המלצת המערכת", icon: "✦", fg: "#3f4a63", bg: "#f6f7fa", solid: "#6b7688" },
};
export const BLOCK_ORDER = ["approved", "alt", "interested", "pending", "declined"];

// תוכן הכותרת של בלוק: סימן, שם ומספר.
export function BlockTitle({ kind, count, children }) {
  const b = BLOCKS[kind];
  return (
    <>
      <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white" style={{ background: b.solid }}>{b.icon}</span>
      <span className="text-[14.5px] font-bold" style={{ color: b.fg }}>{b.title}</span>
      <span className="rounded-full bg-white px-2 text-[12px] font-bold tabular-nums" style={{ color: b.fg }}>{count}</span>
      {children}
    </>
  );
}

// בלוק: פס צבע דק בצד, כותרת רכה, ושורות לבנות.
export function Block({ kind, count, extra, children }) {
  const b = BLOCKS[kind];
  return (
    <section aria-label={b.title} className="rounded-[14px] border border-border/70 bg-card" style={{ borderInlineStart: `3px solid ${b.solid}` }}>
      <h3 className="flex flex-wrap items-center gap-2 rounded-t-[12px] px-4 py-2" style={{ background: b.bg }}>
        <BlockTitle kind={kind} count={count}>{extra}</BlockTitle>
      </h3>
      <div className="divide-y divide-border/60">{children}</div>
    </section>
  );
}

// תג המצב הקטן על תמונת המרצה.
export function StatusBadge({ kind }) {
  const b = BLOCKS[kind];
  if (!b) return null;
  return (
    <span aria-hidden="true" className="absolute -bottom-0.5 -start-1 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8.5px] font-extrabold text-white ring-2 ring-card" style={{ background: b.solid }}>{b.icon}</span>
  );
}

// התאמת ערכים: נקודה לכל ערך שהלקוח בחר, ירוקה כשהמרצה מתאים. השמות — במעבר עכבר.
export function ValueDots({ rank, className }) {
  const total = rank?.total || 0;
  const got = rank?.matched?.length || 0;
  const label = total ? `${got} מתוך ${total} ערכים תואמים${got ? `: ${rank.matched.join(", ")}` : ""}` : "לא נבחרו ערכים ללקוח";
  return (
    <span role="img" aria-label={label} title={label} className={cn("flex flex-wrap justify-center gap-1", className)}>
      {total
        ? Array.from({ length: total }).map((_, i) => <span key={i} className={cn("h-2 w-2 rounded-full", i < got ? "bg-[#15803d]" : "bg-[#d5dbe2]")} />)
        : <span className="text-[13px] text-muted-foreground">—</span>}
    </span>
  );
}
