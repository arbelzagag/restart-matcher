import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { getContactForm } from "@/lib/contact-form-fns";
import { nextActionOf } from "@/lib/next-action";
import AssignmentSection from "./AssignmentSection";
import BackStageDialog from "./BackStageDialog";
import { GROUPS, FIELD_KEYS, EMPTY_INQUIRY, formFromView, missingOf, nextStepOf, isFilled, isIndividual, excludedOf, manualRequired } from "@/lib/inquiry";
import { sendBlockers } from "@/lib/availability-rule";
import ClientRequestsBlock from "./ClientRequestsBlock";
import ClientValuesEditor from "./ClientValuesEditor";
import ExtraLecturerConfirmDialog from "./ExtraLecturerConfirmDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { stageByStatus } from "@/lib/stages";
import InquiryHeader from "./InquiryHeader";
import ChecklistGroup from "./ChecklistGroup";
import DecisionPanel from "./DecisionPanel";
import HeldStep from "./HeldStep";
import InquiryNotesBlock from "./InquiryNotesBlock";
import ConversationNotes from "./ConversationNotes";
import LecturerSection from "./LecturerSection";
import ClientMatchHint from "./ClientMatchHint";
import useClientMatch from "./useClientMatch";
import useInquiryActions from "./useInquiryActions";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// עמוד הפנייה: רשימת פרטים לאישור, לוח החלטה, מרצים והערות. opportunity ריק = פנייה חדשה.
export default function InquiryWorkspace({ opportunity }) {
  const isNew = !opportunity;
  const [form, setForm] = useState(() => (opportunity ? formFromView(opportunity) : EMPTY_INQUIRY));
  const [confirmed, setConfirmed] = useState(() => opportunity?.confirmedFields || []);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [selected, setSelected] = useState([]);
  const [accountId, setAccountId] = useState(null);
  const [pendingSend, setPendingSend] = useState(null);
  const [backTo, setBackTo] = useState(null);
  const { lecturers } = useOpportunityStore();
  // שמות הערכים שנבחרו כעת בטופס — לחישוב המלצות המרצים בזמן אמת.
  const { data: catalog } = useQuery({ queryKey: ["contact-form-options"], queryFn: () => getContactForm(), staleTime: 5 * 60 * 1000 });
  const valueNames = useMemo(() => {
    const byId = new Map((catalog?.values || []).map((v) => [v.id, v.name]));
    return catalog ? (form.valueIds || []).map((id) => byId.get(id) || `#${id}`) : opportunity?.valueNames || [];
  }, [catalog, form.valueIds, opportunity?.valueNames]);
  const { accountMatches, phoneMatch, contactOf } = useClientMatch(form, isNew);
  const actions = useInquiryActions({ opportunity, form, confirmed, setErrors, setDirty, dirty, match: { accountId: accountId === "new" ? null : accountId, phoneMatch } });
  // שמירה אוטומטית בפנייה קיימת: סיכום שיחה אחרי השהיה קצרה, סימון V מיד.
  const editRef = useRef(0);
  const [autoTick, setAutoTick] = useState(null);
  useEffect(() => {
    if (!autoTick || isNew) return;
    const t = setTimeout(() => actions.autoSave(editRef), autoTick.delay);
    return () => clearTimeout(t);
  }, [autoTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const queueAutoSave = (delay) => setAutoTick({ delay, at: editRef.current });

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

  // אישור (V) אינו ניתן אוטומטית: הזנה רגילה משאירה את הפרט ״לבירור״.
  // שינוי ערך שאושר או ריקון הערך מבטלים את האישור; ערך שלא השתנה שומר עליו.
  const set = (key, val) => {
    const changedValue = String(form[key] ?? "") !== String(val ?? "");
    const now = String(val ?? "").trim() !== "";
    setForm((p) => ({ ...p, [key]: val }));
    if (key === "orgName") setAccountId(null);
    if (FIELD_KEYS.includes(key)) setConfirmed((c) => (!now ? c.filter((k) => k !== key) : changedValue && c.includes(key) ? c.filter((k) => k !== key) : c));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
    editRef.current += 1;
    if (key === "notes") queueAutoSave(800);
  };
  // הסרת V = ״לבירור״ (הערך נשמר). סימון אינו משנה שלב או שיבוץ.
  const toggle = (key) => {
    if (!isFilled(form, key)) return;
    setConfirmed((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
    editRef.current += 1;
    queueAutoSave(0);
  };
  const toggleLecturer = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  // שדות החובה של מסלול הקליטה — מחוץ לצ׳קליסט ולמונה.
  const excluded = excludedOf(isNew ? manualRequired(form) : opportunity.intakeRequired);
  const missing = missingOf(form, confirmed, excluded);
  const complete = missing.length === 0;
  // אותה מדיניות שליחה שהשרת אוכף — הסיבות שמונעות שליחת בקשות זמינות מוצגות כאן.
  const sendReasons = isNew ? [] : sendBlockers({
    assigned: !!opportunity.lecturer,
    callCompletedAt: opportunity.callCompletedAt,
    salesStatus: opportunity.salesStatus,
    operationalStatus: opportunity.opStatus,
    missingLabels: missing.map((m) => m.label),
  });
  const canSend = sendReasons.length === 0;
  const stageNum = isNew ? 1 : stageByStatus(opportunity.status).num;
  const sentCount = (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").length;
  // משלב 3 ומעלה הצעד הבא נגזר מתשובות המרצים והשיבוץ — באותו עמוד.
  const later = !isNew && stageNum >= 3 ? nextActionOf(opportunity) : null;
  // הזמנה מתוכננת — הצעד הבא הוא אישור שההרצאה התקיימה (שלב 6), כשמועדה הגיע ועם מספר משתתפים.
  const step = !isNew && stageNum === 5
    ? { key: "held", title: "תיעוד ביצוע", desc: later?.action === "תיעוד ביצוע" ? "לאשר שההרצאה התקיימה ולעדכן כמה השתתפו" : "מרצה שובץ, ההרצאה מתוכננת. אחרי המועד מאשרים שהתקיימה" }
    : !isNew && stageNum >= 3
    ? { key: "assign", title: later?.action || "ההרצאה התקיימה", desc: later?.desc || "אפשר לעדכן את מספר המשתתפים בפועל", label: stageNum >= 6 ? "לסיכום ההרצאה" : "למרצים ולשיבוץ" }
    : nextStepOf({ isNew, stageNum, complete, sentCount, feeOpen: !isFilled(form, "fee"), selectedCount: selected.length, missingLabels: missing.map((m) => m.label) });
  const skip = [...(form.format === "virtual" ? ["location"] : []), ...(isIndividual(form) ? ["orgName"] : [])];
  // מעבר שלב ידני (סרגל או קודם/הבא): אחורה תמיד; קדימה לממתינה לתשובות רק כשהכל אושר ונשלחו בקשות.
  const goTo = (n) => {
    if (n === stageNum) return;
    if (stageNum === 1 && n >= 2 && !opportunity.callCompletedAt) {
      return toast("עוד לא עוברים לבירור ומחיר", { description: "קודם מסמנים שהשיחה עם הלקוח התקיימה, בכפתור «השיחה התקיימה»" });
    }
    if (n < stageNum) return setBackTo(n);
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
  const doSend = (ids) => actions.send(ids, null).then((ok) => ok && setSelected((s) => s.filter((x) => !ids.includes(x))));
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
  // בחירת לקוח קיים ממלאת את פרטי הארגון ואיש הקשר הראשי.
  const pickAccount = (a) => {
    if (!a) return setAccountId(null);
    const c = contactOf(a);
    set("orgName", a.account_name || "");
    setAccountId(a.id);
    if (a.customer_type) set("customerType", a.customer_type);
    if (c?.full_name) set("contactName", c.full_name);
    if (c?.phone || a.phone) set("phone", c?.phone || a.phone);
    if (c?.email || a.email) set("email", c?.email || a.email);
  };
  const nameOf = (id) => lecturers.find((l) => l.id === id)?.name || "מרצה";
  const groupProps = {
    compact: true, form, confirmed, set, toggle, errors, skip, excluded,
    extra: {
      orgName: isNew && <ClientMatchHint query={form.orgName} matches={accountMatches} selectedId={accountId} onSelect={pickAccount} onCreateNew={() => setAccountId("new")} />,
      phone: isNew && phoneMatch && <p className="mt-1.5 text-[12px] text-primary">איש קשר קיים: {phoneMatch.full_name}</p>,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12">
      <InquiryHeader title={(isIndividual(form) ? "" : form.orgName.trim()) || form.contactName.trim() || "פנייה חדשה"} subtitle={subtitle} source={opportunity?.source} stageNum={stageNum} onSelectStage={!isNew ? goTo : undefined} busy={actions.busy} pendingStage={actions.pendingStage} />
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_300px] lg:gap-12">
        <div className="rise-anim min-w-0 space-y-10" style={{ animationDelay: "0.08s" }}>
          {!isNew && stageNum >= 3 && <AssignmentSection opportunity={opportunity} stageNum={stageNum} />}
          <div className="grid gap-10 md:grid-cols-2 md:gap-8">
            <div className="space-y-10">
              <ChecklistGroup group={GROUPS[0]} {...groupProps} />
              {/* במסך צר — העסקה מתחת ללקוח במקום בלוח הצד */}
              <div className="lg:hidden"><ChecklistGroup group={GROUPS[2]} {...groupProps} /></div>
            </div>
            <ChecklistGroup group={GROUPS[1]} {...groupProps} />
          </div>
          {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}
          <ClientRequestsBlock formAnswers={opportunity?.formAnswers || []} />
          <ClientValuesEditor value={form.valueIds} onChange={(v) => set("valueIds", v)} />
          {isNew ? (
            <p className="border-t border-border/70 pt-6 text-[14px] text-muted-foreground">בחירת מרצים ושליחת בקשות זמינות — אחרי פתיחת הפנייה</p>
          ) : (
            <>
            {stageNum <= 4 && !opportunity.lecturer && (
            <LecturerSection
              opportunity={opportunity}
              valueNames={valueNames}
              selected={selected}
              toggle={toggleLecturer}
              onSend={send}
              onCancelInvite={(checkId, lecturerId) => actions.cancelInvite(checkId).then((ok) => ok && setSelected((s) => s.filter((x) => x !== lecturerId)))}
              onAltDate={actions.answerAltDate}
              canSend={canSend}
              blockers={sendReasons}
              busy={actions.busy}
              waDetails={{ date: form.date, time: form.time, format: form.format, location: form.location }}
            />
            )}
            </>
          )}
        </div>
        <DecisionPanel
          deal={<ChecklistGroup group={GROUPS[2]} {...groupProps} />}
          clientNotes={<InquiryNotesBlock clientNotes={form.clientNotes} set={set} />}
          notes={<ConversationNotes notes={form.notes} set={set} saveState={isNew ? null : actions.saveState} />}
          step={step}
          stepAction={step.key === "held" && (
            <HeldStep key={opportunity.id} hasLecturer={!!opportunity.lecturer} date={form.date} busy={actions.busy} onConfirm={actions.markHeld} />
          )}
          onStep={onStep}
          busy={actions.busy}
          dirty={dirty}
          onSave={actions.save}
          isNew={isNew}
          stageNum={stageNum}
          opportunityId={opportunity?.id}
          invitedCount={sentCount}
        />
      </div>
      <ExtraLecturerConfirmDialog
        open={!!pendingSend}
        preferredNames={preferredIds.map(nameOf)}
        pendingPreferredNames={pendingSend ? preferredIds.filter((id) => !activeSentIds().has(id)).map(nameOf) : []}
        sentPreferredNames={pendingSend ? preferredIds.filter((id) => activeSentIds().has(id)).map(nameOf) : []}
        extraNames={(pendingSend || []).filter((id) => !preferredIds.includes(id)).map(nameOf)}
        onConfirm={confirmSend}
        onCancel={() => setPendingSend(null)}
      />
      <BackStageDialog current={stageNum} target={backTo} releasesLecturer={!!opportunity?.lecturer && backTo <= 4} clearsAttendees={stageNum === 6} onConfirm={confirmBack} onCancel={() => setBackTo(null)} />
    </div>
  );
}