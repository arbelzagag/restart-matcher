// לשוניות הנושאים במסך הדוחות: הרצאות, פניות, מרצים. כל המספרים מחושבים מ-report-metrics,
// לפי אותה תקופה ואותם מסננים שנבחרו למעלה. לחיצה על כל מספר פותחת את הפניות שמאחוריו.
import { useMemo } from "react";
import { metricContext, measure, measureSeries, lecturerAnswerTable, pct } from "@/lib/report-metrics";
import { Section, BarList, GroupedBars, StatTile, AnswersTable } from "./ReportCards";

const LOG_SINCE = "19/12/2026";
const ofText = (part, whole, what) => (whole ? `מתוך ${whole.toLocaleString("he-IL")} ${what} (${pct(part, whole)}%)` : "");

function GrainSelect({ value, onChange }) {
  return (
    <div className="flex justify-end">
      <select aria-label="חלוקה בגרף" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]">
        <option value="auto">חלוקה אוטומטית</option>
        <option value="week">לפי שבוע</option>
        <option value="month">לפי חודש</option>
        <option value="quarter">לפי רבעון</option>
      </select>
    </div>
  );
}

function LecturesTab({ ctx, period, grain, onGrain, open, yearStart }) {
  const held = measure(ctx, "held", period);
  const cancelled = measure(ctx, "cancelled", period, { breakdown: "cancelReason" });
  const scheduled = measure(ctx, "scheduled", period);
  const changes = measure(ctx, "dateChanges", period, { breakdown: "afterAssignment" });
  const byActor = measure(ctx, "dateChanges", period, { breakdown: "actor" });
  const planned = held.value + cancelled.value + scheduled.value;
  const after = changes.groups.find((g) => g.key === "after")?.value || 0;
  const series = measureSeries(ctx, ["held", "cancelled"], period, grain, yearStart);
  return (
    <>
      <section aria-label="הרצאות במספרים" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="התקיימו" value={held.value} of={ofText(held.value, planned, "הרצאות בתקופה")} onOpen={() => open("הרצאות שהתקיימו", held.ids)} />
        <StatTile label="בוטלו או לא התקיימו" value={cancelled.value} tone={cancelled.value ? "bad" : undefined} of={ofText(cancelled.value, planned, "הרצאות בתקופה")} onOpen={() => open("בוטלו או לא התקיימו", cancelled.ids)} />
        <StatTile label="משובצות ועוד לא סומנו" value={scheduled.value} note="כולל הרצאות שמועדן עבר ועוד לא עודכנו" onOpen={() => open("משובצות ועוד לא סומנו", scheduled.ids)} />
        <StatTile label="שינויי מועד" value={changes.value} of={changes.value ? `${after} מהם אחרי ששובץ מרצה` : ""} since={LOG_SINCE} onOpen={() => open("הרצאות ששינו מועד", changes.ids)} />
      </section>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Section wide title="הרצאות לאורך זמן" subtitle="התקיימו מול בוטלו, לפי תאריך ההרצאה. בחירת ״לפי חודש״ מציגה חודש־חודש.">
          <GrainSelect value={grain} onChange={onGrain} />
          <GroupedBars
            series={series}
            metrics={[{ id: "held", label: "התקיימו", color: "bg-primary" }, { id: "cancelled", label: "בוטלו / לא התקיימו", color: "bg-rose-500" }]}
            onOpen={(b, m) => open(`${m.label} · ${b.label}`, b.values[m.id].ids)}
            empty="אין הרצאות בתקופה הזו"
          />
        </Section>
        <Section title="מי ביטל" subtitle={cancelled.value ? ofText(cancelled.value, planned, "הרצאות") : "אף הרצאה לא בוטלה בתקופה"}>
          <BarList rows={cancelled.groups} color="bg-rose-600" empty="אין הרצאות שבוטלו בתקופה הזו" onOpen={(r) => open(`בוטלו · ${r.label}`, r.ids)} />
        </Section>
        <Section title="שינויי מועד: לפני או אחרי שיבוץ" subtitle={`שינוי של תאריך או שעה שכבר נקבעו. נספר מ־${LOG_SINCE}.`}>
          <BarList rows={changes.groups} color="bg-amber-500" empty="לא היו שינויי מועד בתקופה הזו" onOpen={(r) => open(`שינויי מועד · ${r.label}`, r.ids)} />
        </Section>
        <Section title="שינויי מועד: מי שינה" subtitle="מי עדכן את המועד במערכת (לא מי ביקש את השינוי).">
          <BarList rows={byActor.groups} color="bg-amber-500" empty="לא היו שינויי מועד בתקופה הזו" onOpen={(r) => open(`שינויי מועד · ${r.label}`, r.ids)} />
        </Section>
      </div>
    </>
  );
}

function InquiriesTab({ ctx, period, grain, onGrain, open, yearStart }) {
  const fresh = measure(ctx, "newInquiries", period, { breakdown: "category" });
  const sources = measure(ctx, "newInquiries", period, { breakdown: "source" });
  const closed = measure(ctx, "closed", period);
  const lost = measure(ctx, "lost", period, { breakdown: "lossReason" });
  const decided = closed.value + lost.value;
  const series = measureSeries(ctx, ["newInquiries", "closed", "lost"], period, grain, yearStart);
  return (
    <>
      <section aria-label="פניות במספרים" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="פניות שנכנסו" value={fresh.value} note="לפי תאריך הפתיחה" onOpen={() => open("פניות שנכנסו", fresh.ids)} />
        <StatTile label="נסגרו (אושרו)" value={closed.value} tone="good" of={ofText(closed.value, decided, "פניות שהוכרעו")} onOpen={() => open("פניות שנסגרו", closed.ids)} />
        <StatTile label="לא יצאו לפועל" value={lost.value} tone={lost.value ? "bad" : undefined} of={ofText(lost.value, decided, "פניות שהוכרעו")} onOpen={() => open("פניות שלא יצאו לפועל", lost.ids)} />
      </section>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Section full title="פניות לאורך זמן" subtitle="כמה נכנסו, כמה נסגרו וכמה לא יצאו לפועל בכל תקופה.">
          <GrainSelect value={grain} onChange={onGrain} />
          <GroupedBars
            series={series}
            metrics={[
              { id: "newInquiries", label: "נכנסו", color: "bg-sky-600" },
              { id: "closed", label: "נסגרו", color: "bg-primary" },
              { id: "lost", label: "לא יצאו לפועל", color: "bg-orange-500" },
            ]}
            onOpen={(b, m) => open(`${m.label} · ${b.label}`, b.values[m.id].ids)}
            empty="אין פניות בתקופה הזו"
          />
        </Section>
        <Section title="למה פניות לא יצאו לפועל">
          <BarList rows={lost.groups} color="bg-orange-600" empty="אין פניות שלא יצאו לפועל בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
        </Section>
        <Section title="פניות לפי סוג לקוח">
          <BarList rows={fresh.groups} empty="אין פניות חדשות בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
        </Section>
        <Section title="פניות לפי מקור">
          <BarList rows={sources.groups} empty="אין פניות חדשות בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
        </Section>
      </div>
    </>
  );
}

function LecturersTab({ ctx, period, open }) {
  const asked = measure(ctx, "asked", period);
  const pick = (id) => measure(ctx, id, period);
  const [yes, no, waiting, alt, back] = ["available", "unavailable", "noReply", "altProposed", "withdrawals"].map(pick);
  const table = lecturerAnswerTable(ctx, period);
  const COL = { asked: "נשאלו", available: "יכלו", unavailable: "לא יכלו", noReply: "לא ענו", altProposed: "הציעו מועד אחר", withdrawals: "חזרו בהם", held: "הרצאות שהתקיימו" };
  return (
    <>
      <section aria-label="מרצים במספרים" className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-6">
        <StatTile label="בקשות זמינות שנשלחו" value={asked.value} note="לפי יום השליחה" onOpen={() => open("בקשות זמינות שנשלחו", asked.ids)} />
        <StatTile label="סימנו שיכולים" value={yes.value} tone="good" of={ofText(yes.value, asked.value, "בקשות")} onOpen={() => open("סימנו שיכולים", yes.ids)} />
        <StatTile label="סימנו שלא יכולים" value={no.value} of={ofText(no.value, asked.value, "בקשות")} onOpen={() => open("סימנו שלא יכולים", no.ids)} />
        <StatTile label="עוד לא ענו" value={waiting.value} of={ofText(waiting.value, asked.value, "בקשות")} onOpen={() => open("עוד לא ענו", waiting.ids)} />
        <StatTile label="הציעו מועד אחר" value={alt.value} onOpen={() => open("הציעו מועד אחר", alt.ids)} />
        <StatTile label="חזרו בהם" value={back.value} tone={back.value ? "bad" : undefined} note="אמרו שיכולים ואחר כך ביטלו" since={LOG_SINCE} onOpen={() => open("מרצים שחזרו בהם", back.ids)} />
      </section>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Section full title="מרצים: מה ענו ומה קרה אחר כך" subtitle="בקשות שנשלחו בתקופה (בלי טיוטות). האחוזים הם מתוך מה שהמרצה נשאל/ה.">
          <AnswersTable table={table} onOpen={(r, c) => open(`${r.id === "total" ? "כל המרצים" : r.name} · ${COL[c.id]}`, r[c.id].ids)} />
        </Section>
      </div>
    </>
  );
}

export const TABS = [
  { id: "overview", label: "סקירה" },
  { id: "lectures", label: "הרצאות" },
  { id: "inquiries", label: "פניות" },
  { id: "lecturers", label: "מרצים" },
];

export default function TopicTab({ tab, fd, lecturers, ...rest }) {
  const ctx = useMemo(() => metricContext(fd, lecturers), [fd, lecturers]);
  if (tab === "lectures") return <LecturesTab ctx={ctx} {...rest} />;
  if (tab === "inquiries") return <InquiriesTab ctx={ctx} {...rest} />;
  if (tab === "lecturers") return <LecturersTab ctx={ctx} {...rest} />;
  return null;
}
