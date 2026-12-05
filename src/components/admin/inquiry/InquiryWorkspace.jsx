import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { nextActionOf } from "@/lib/next-action";
import AssignmentSection from "./AssignmentSection";
import BackStageDialog from "./BackStageDialog";
import { GROUPS, FIELD_KEYS, EMPTY_INQUIRY, formFromView, missingOf, requiredKeys, nextStepOf, isFilled, isIndividual, excludedOf, manualRequired } from "@/lib/inquiry";
import ClientRequestsBlock from "./ClientRequestsBlock";
import ClientValuesEditor from "./ClientValuesEditor";
import ExtraLecturerConfirmDialog from "./ExtraLecturerConfirmDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { stageByStatus } from "@/lib/stages";
import InquiryHeader from "./InquiryHeader";
import ChecklistGroup from "./ChecklistGroup";
import DecisionPanel from "./DecisionPanel";
import InquiryNotesBlock from "./InquiryNotesBlock";
import LecturerSection from "./LecturerSection";
import ClientMatchHint from "./ClientMatchHint";
import useClientMatch from "./useClientMatch";
import useInquiryActions from "./useInquiryActions";
import WhatsAppQueueDialog from "./WhatsAppQueueDialog";
import { DEFAULT_WA_TEMPLATE, waValuesOf } from "@/lib/whatsapp-template";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// עמוד הפנייה: רשימת פרטים לאישור, לוח החלטה, מרצים והערות. opportunity ריק = פנייה חדשה.
export default function InquiryWorkspace({ opportunity }) {
  const isNew = !opportunity;
  const [form, setForm] = useState(() => (opportunity ? formFromView(opportunity) : EMPTY_INQUIRY));
  const [confirmed, setConfirmed] = useState(() => opportunity?.confirmedFields || []);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [selected, setSelected] = useState([]);
  const [whatsapp, setWhatsapp] = useState(false);
  const [waMessage, setWaMessage] = useState(DEFAULT_WA_TEMPLATE);
  const [accountId, setAccountId] = useState(null);
  const [pendingSend, setPendingSend] = useState(null);
  const [backTo, setBackTo] = useState(null);
  const { lecturers } = useOpportunityStore();
  const { accountMatches, phoneMatch } = useClientMatch(form, isNew);
  const actions = useInquiryActions({ opportunity, form, confirmed, setErrors, setDirty, dirty, match: { accountId, phoneMatch } });

  // נתונים שהתעדכנו בשרת נטענים מחדש — רק כשאין שינויים שלא נשמרו.
  useEffect(() => {
    if (!opportunity || dirty) return;
    setForm(formFromView(opportunity));
    setConfirmed(opportunity.confirmedFields || []);
  }, [opportunity]); // eslint-disable-line react-hooks/exhaustive-deps

  // בקשת הלקוח מהטופס שעוד לא נשלחה — מסומנת מראש.
  useEffect(() => {
    const sentIds = new Set((opportunity?.invited || []).map((r) => r.lecturerId));
    setSelected((opportunity?.preferred || []).filter((id) => !sentIds.has(id)));
  }, [opportunity?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // פרט שהתמלא מקבל V אוטומטית; פרט שהתרוקן מאבד אותו; פרט שסומן ״לבירור״ נשאר כך גם כשעורכים אותו.
  const set = (key, val) => {
    const was = isFilled(form, key);
    const now = String(val ?? "").trim() !== "";
    setForm((p) => ({ ...p, [key]: val }));
    if (FIELD_KEYS.includes(key)) setConfirmed((c) => (!now ? c.filter((k) => k !== key) : !was && !c.includes(key) ? [...c, key] : c));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };
  // הסרת V = ״לבירור״ (הערך נשמר). סימון אינו משנה שלב או שיבוץ.
  const toggle = (key) => {
    if (!isFilled(form, key)) return;
    setConfirmed((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };
  const toggleLecturer = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  // שדות החובה של מסלול הקליטה — מחוץ לצ׳קליסט ולמונה.
  const excluded = excludedOf(isNew ? manualRequired(form) : opportunity.intakeRequired);
  const missing = missingOf(form, confirmed, excluded);
  const complete = missing.length === 0;
  const stageNum = isNew ? 1 : stageByStatus(opportunity.status).num;
  const sentCount = (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").length;
  // משלב 3 ומעלה הצעד הבא נגזר מתשובות המרצים והשיבוץ — באותו עמוד.
  const later = !isNew && stageNum >= 3 ? nextActionOf(opportunity) : null;
  const step = !isNew && stageNum >= 3
    ? { key: "assign", title: later?.action || "ההרצאה התקיימה", desc: later?.desc || "אפשר לעדכן את מספר המשתתפים בפועל", label: stageNum >= 6 ? "לסיכום ההרצאה" : "למרצים ולשיבוץ" }
    : nextStepOf({ isNew, stageNum, complete, sentCount, selectedCount: selected.length, missingLabels: missing.map((m) => m.label) });
  const moverHint = stageNum === 1 && !opportunity?.callCompletedAt
    ? "המעבר לבירור ומחיר נפתח רק אחרי סימון «השיחה התקיימה»."
    : stageNum === 2
      ? "המעבר לממתינה לתשובות קורה אוטומטית ברגע שכל הפרטים אושרו (V) ונשלחו בקשות למרצים"
      : stageNum >= 3
        ? "חזרה לשלב קודם מתבצעת אחרי אישור, פרטים, אישורים ובקשות שנשלחו לא נמחקים"
        : "אפשר גם ללחוץ על שלב בסרגל למעלה, שינוי שלב לא מוחק פרטים, אישורים או הערות";
  const skip = [...(form.format === "virtual" ? ["location"] : []), ...(isIndividual(form) ? ["orgName"] : [])];
  // מעבר שלב ידני (סרגל או קודם/הבא): אחורה תמיד; קדימה לממתינה לתשובות רק כשהכל אושר ונשלחו בקשות.
  const goTo = (n) => {
    if (n === stageNum) return;
    if (stageNum === 1 && n >= 2 && !opportunity.callCompletedAt) {
      return toast("עוד לא עוברים לבירור ומחיר", { description: "קודם מסמנים שהשיחה עם הלקוח התקיימה, בכפתור «השיחה התקיימה»" });
    }
    if (n < stageNum && stageNum >= 3) return setBackTo(n);
    if (n === 3 && n > stageNum) {
      if (!complete) return actions.proceed(missing);
      if (!sentCount) {
        toast("עוד לא עוברים לשלב הבא", { description: "עדיין לא נשלחו בקשות זמינות למרצים" });
        return document.getElementById("lecturers")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    return actions.setStage(n);
  };
  // חזרה מאושרת לשלב קודם — השרת משחרר שיבוץ כשצריך. בקשות הזמינות והפרטים נשמרים.
  const confirmBack = () => {
    const n = backTo;
    setBackTo(null);
    actions.setStage(n);
  };
  const subtitle = useMemo(() => [form.topic, fmtDate(form.date), form.time].filter(Boolean).join(" · "), [form.topic, form.date, form.time]);

  const onStep = () => {
    if (step.key === "create") return actions.create();
    if (step.key === "call_done") return actions.callDone();
    if (step.key === "advance") return actions.setStage(3);
    if (step.key === "continue") return actions.proceed(missing);
    if (step.key === "assign") return document.getElementById("assign")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (step.key === "send") {
      const sentIds = new Set((opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").map((r) => r.lecturerId));
      const fresh = selected.filter((id) => !sentIds.has(id));
      if (fresh.length) return send(fresh);
      return document.getElementById("lecturers")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return actions.save();
  };
  const preferredIds = opportunity?.preferred || [];
  const activeSentIds = () => new Set((opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").map((r) => r.lecturerId));
  const doSend = (ids) => actions.send(ids, whatsapp ? waMessage : null).then((ok) => ok && setSelected((s) => s.filter((x) => !ids.includes(x))));
  // הלקוח ביקש מרצה מסוים וניר בוחר מרצה נוסף → אישור לפני כל זימון, והמרצה המבוקש מצורף אוטומטית.
  const send = (ids) => {
    const extra = ids.filter((id) => !preferredIds.includes(id));
    if (preferredIds.length && extra.length) { setPendingSend(ids); return Promise.resolve(false); }
    return doSend(ids);
  };
  const confirmSend = () => {
    const sentIds = activeSentIds();
    const ids = [...new Set([...pendingSend, ...preferredIds])].filter((id) => !sentIds.has(id));
    setPendingSend(null);
    return doSend(ids);
  };
  const nameOf = (id) => lecturers.find((l) => l.id === id)?.name || "מרצה";
  const sendWhatsApp = (lecs) => {
    actions.openWhatsApp(lecs, waMessage);
    setSelected((s) => s.filter((x) => !lecs.some((l) => l.id === x)));
  };
  const previewValues = waValuesOf(form, "", typeof window === "undefined" ? "" : window.location.origin);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12">
      <InquiryHeader title={(isIndividual(form) ? "" : form.orgName.trim()) || form.contactName.trim() || "פנייה חדשה"} subtitle={subtitle} source={opportunity?.source} stageNum={stageNum} onSelectStage={!isNew ? goTo : undefined} busy={actions.busy} />
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_300px] lg:gap-12">
        <div className="rise-anim min-w-0 space-y-10" style={{ animationDelay: "0.08s" }}>
          {!isNew && stageNum >= 3 && <AssignmentSection opportunity={opportunity} stageNum={stageNum} />}
          {[GROUPS.slice(0, 2), [GROUPS[2], "values"]].map((pair, i) => (
            <div key={i} className={i === 0 ? "grid gap-10 md:grid-cols-2 md:gap-8" : "grid gap-8 rounded-2xl border border-border/80 bg-card/60 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-0 md:divide-x md:divide-x-reverse md:divide-border/70 md:p-6 md:[&>*]:px-6 md:[&>*:first-child]:ps-0 md:[&>*:last-child]:pe-0"}>
              {pair.map((g) => g === "values" ? (
                <ClientValuesEditor key="values" value={form.valueIds} onChange={(v) => set("valueIds", v)} />
              ) : (
            <ChecklistGroup
              key={g.title}
              compact
              group={g}
              form={form}
              confirmed={confirmed}
              set={set}
              toggle={toggle}
              errors={errors}
              skip={skip}
              excluded={excluded}
              extra={{
                orgName: isNew && <ClientMatchHint matches={accountMatches} selectedId={accountId} onSelect={setAccountId} />,
                phone: isNew && phoneMatch && <p className="mt-1.5 text-[12px] text-primary">איש קשר קיים: {phoneMatch.full_name}</p>,
              }}
            />
              ))}
            </div>
          ))}
          {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}
          <InquiryNotesBlock clientNotes={form.clientNotes} notes={form.notes} set={set} />
          <ClientRequestsBlock formAnswers={opportunity?.formAnswers || []} />
          {isNew ? (
            <p className="border-t border-border/70 pt-6 text-[14px] text-muted-foreground">בחירת מרצים ושליחת בקשות זמינות — אחרי פתיחת הפנייה</p>
          ) : (
            <>
            {stageNum <= 4 && !opportunity.lecturer && (
            <LecturerSection
              opportunity={opportunity}
              topic={form.topic}
              selected={selected}
              toggle={toggleLecturer}
              onSend={send}
              onWhatsApp={sendWhatsApp}
              onCancelInvite={(checkId, lecturerId) => actions.cancelInvite(checkId).then((ok) => ok && setSelected((s) => s.filter((x) => x !== lecturerId)))}
              canSend={complete}
              missingCount={missing.length}
              busy={actions.busy}
              whatsapp={whatsapp}
              setWhatsapp={setWhatsapp}
              waMessage={waMessage}
              setWaMessage={setWaMessage}
              previewValues={previewValues}
            />
            )}
            </>
          )}
        </div>
        <DecisionPanel
          total={requiredKeys(form, excluded).length}
          missing={missing}
          step={step}
          onStep={onStep}
          busy={actions.busy}
          dirty={dirty}
          onSave={actions.save}
          isNew={isNew}
          stageNum={stageNum}
          onStage={goTo}
          opportunityId={opportunity?.id}
          invitedCount={sentCount}
          moverHint={moverHint}
        />
      </div>
      <WhatsAppQueueDialog queue={actions.waQueue} onClose={actions.closeWaQueue} />
      <ExtraLecturerConfirmDialog
        open={!!pendingSend}
        preferredNames={preferredIds.map(nameOf)}
        extraNames={(pendingSend || []).filter((id) => !preferredIds.includes(id)).map(nameOf)}
        onConfirm={confirmSend}
        onCancel={() => setPendingSend(null)}
      />
      <BackStageDialog target={backTo} releasesLecturer={!!opportunity?.lecturer && backTo <= 4} onConfirm={confirmBack} onCancel={() => setBackTo(null)} />
    </div>
  );
}