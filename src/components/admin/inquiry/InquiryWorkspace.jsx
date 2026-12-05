import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { nextActionOf } from "@/lib/next-action";
import AssignmentSection from "./AssignmentSection";
import BackStageDialog from "./BackStageDialog";
import { GROUPS, FIELDS, EMPTY_INQUIRY, formFromView, missingOf, requiredKeys, nextStepOf, isFilled } from "@/lib/inquiry";
import UnconfirmDialog from "./UnconfirmDialog";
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
  const [pendingKey, setPendingKey] = useState(null);
  const [pendingSend, setPendingSend] = useState(null);
  const [backTo, setBackTo] = useState(null);
  const { lecturers, updateOpportunity } = useOpportunityStore();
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

  const set = (key, val) => {
    setForm((p) => ({ ...p, [key]: val }));
    if (!String(val).trim()) setConfirmed((c) => c.filter((k) => k !== key));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };
  const toggle = (key) => {
    if (!isFilled(form, key)) return;
    // הסרת V מפרט חובה אחרי שהפנייה כבר עברה את ״בירור ומחיר״ — מבקשים אישור, כי זה מחזיר לשלב 2.
    if (confirmed.includes(key) && stageNum >= 3 && stageNum <= 4 && requiredKeys(form).includes(key)) return setPendingKey(key);
    setConfirmed((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };
  const toggleLecturer = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const missing = missingOf(form, confirmed);
  const complete = missing.length === 0;
  const stageNum = isNew ? 1 : stageByStatus(opportunity.status).num;
  const sentCount = (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").length;
  // משלב 3 ומעלה הצעד הבא נגזר מתשובות המרצים והשיבוץ — באותו עמוד.
  const later = !isNew && stageNum >= 3 ? nextActionOf(opportunity) : null;
  const step = !isNew && stageNum >= 3
    ? { key: "assign", title: later?.action || "ההרצאה התקיימה", desc: later?.desc || "אפשר לעדכן את מספר המשתתפים בפועל.", label: stageNum >= 6 ? "לסיכום ההרצאה" : "למרצים ולשיבוץ" }
    : nextStepOf({ isNew, stageNum, complete, sentCount, selectedCount: selected.length, missingLabels: missing.map((m) => m.label) });
  const moverHint = stageNum === 1 && !opportunity?.callCompletedAt
    ? "המעבר לבירור ומחיר נפתח רק אחרי סימון «השיחה התקיימה»."
    : stageNum === 2
      ? "המעבר לממתינה לתשובות קורה אוטומטית ברגע שכל הפרטים אושרו (V) ונשלחו בקשות למרצים."
      : stageNum >= 3
        ? "חזרה לשלב קודם מתבצעת אחרי אישור. פרטים, אישורים ובקשות שנשלחו לא נמחקים."
        : "אפשר גם ללחוץ על שלב בסרגל למעלה. שינוי שלב לא מוחק פרטים, אישורים או הערות.";
  // סימון ה-V האחרון כשבקשות כבר נשלחו → הפנייה עוברת לבד לממתינה לתשובות (רק ברגע ההשלמה, לא אחרי חזרה ידנית).
  const prevComplete = useRef(complete);
  useEffect(() => {
    const justCompleted = complete && !prevComplete.current;
    prevComplete.current = complete;
    if (justCompleted && !isNew && stageNum === 2 && sentCount > 0 && !actions.busy) actions.setStage(3);
  }, [complete]); // eslint-disable-line react-hooks/exhaustive-deps
  const skip = form.format === "virtual" ? ["location"] : [];

  const confirmUnconfirm = () => {
    const next = confirmed.filter((k) => k !== pendingKey);
    setPendingKey(null);
    setConfirmed(next);
    actions.setStage(2, next);
  };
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
  // חזרה מאושרת משלב 3 ומעלה: משחררים שיבוץ אם יש, ואז מעבירים שלב. בקשות הזמינות נשמרות.
  const confirmBack = async () => {
    const n = backTo;
    setBackTo(null);
    if (opportunity.lecturer) {
      const res = await updateOpportunity(opportunity.id, { lecturer: "", status: "ממתין לתשובות" });
      if (res?.ok === false) return;
    }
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
      <InquiryHeader title={form.orgName.trim() || "פנייה חדשה"} subtitle={subtitle} source={opportunity?.source} stageNum={stageNum} onSelectStage={!isNew && stageNum <= 5 ? goTo : undefined} busy={actions.busy} />
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px] lg:gap-16">
        <div className="rise-anim space-y-12" style={{ animationDelay: "0.08s" }}>
          {GROUPS.map((g) => (
            <ChecklistGroup
              key={g.title}
              group={g}
              form={form}
              confirmed={confirmed}
              set={set}
              toggle={toggle}
              errors={errors}
              skip={skip}
              extra={{
                orgName: isNew && <ClientMatchHint matches={accountMatches} selectedId={accountId} onSelect={setAccountId} />,
                topic: opportunity?.valueNames?.length > 0 && <p className="mt-1.5 text-[12px] text-muted-foreground">ערכים שחשובים ללקוח: {opportunity.valueNames.join(" · ")}</p>,
                phone: isNew && phoneMatch && <p className="mt-1.5 text-[12px] text-primary">איש קשר קיים: {phoneMatch.full_name}</p>,
              }}
            />
          ))}
          {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}
          <InquiryNotesBlock clientNotes={form.clientNotes} notes={form.notes} set={set} />
          {isNew ? (
            <p className="border-t border-border/70 pt-6 text-[14px] text-muted-foreground">בחירת מרצים ושליחת בקשות זמינות — אחרי פתיחת הפנייה.</p>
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
            {stageNum >= 3 && <AssignmentSection opportunity={opportunity} stageNum={stageNum} />}
            </>
          )}
        </div>
        <DecisionPanel
          total={requiredKeys(form).length}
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
      <BackStageDialog target={backTo} releasesLecturer={!!opportunity?.lecturer} onConfirm={confirmBack} onCancel={() => setBackTo(null)} />
      <UnconfirmDialog label={pendingKey && FIELDS.find((f) => f.key === pendingKey)?.label} targetStage={2} onConfirm={confirmUnconfirm} onCancel={() => setPendingKey(null)} />
    </div>
  );
}