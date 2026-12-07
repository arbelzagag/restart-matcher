import ContextSection from "./ContextSection";
import InquirySummary from "./InquirySummary";
import PreferredLecturers from "./PreferredLecturers";
import SaveStatus from "./SaveStatus";

// פאנל ההקשר: תקציר קבוע למעלה, קבוצות מידע שנפתחות לפי השלב, וביטול ההרצאה בנפרד בתחתית.
export default function ContextPanel({
  isNew, form, attention, openOf, toggle, nameOf, preferred, invited,
  deal, values, clientNotes, notes, saveState, cancel,
}) {
  const isOpen = (key, extra) => openOf(key, extra);
  const head = (key, extra) => () => toggle(key, extra);

  return (
    <aside className="rise-anim space-y-3" style={{ animationDelay: "0.12s" }}>
      {!isNew && (
        <div className="rounded-2xl border border-border bg-card px-4 pb-3.5 pt-3.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">תקציר הפנייה</div>
          <div className="mt-1.5">
            <InquirySummary form={form} attention={attention} />
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card px-4 py-1">
        {!isNew && (
          <ContextSection
            title="העדפות מרצים"
            meta={preferred.length || null}
            open={isOpen("preferred")}
            onToggle={head("preferred")}
          >
            <PreferredLecturers preferred={preferred} invited={invited} nameOf={nameOf} />
          </ContextSection>
        )}

        <ContextSection
          title="ערכים חשובים ללקוח"
          meta={form.valueIds?.length || null}
          open={isOpen("values")}
          onToggle={head("values")}
        >
          {values}
        </ContextSection>

        {deal}

        <ContextSection title="הערות הלקוח" open={isOpen("clientNotes")} onToggle={head("clientNotes")}>
          {clientNotes}
        </ContextSection>

        <ContextSection
          title="סיכום שיחה פנימי"
          open={isOpen("notes")}
          onToggle={head("notes")}
          status={<SaveStatus state={saveState} />}
        >
          {notes}
        </ContextSection>
      </div>

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}