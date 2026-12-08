import { useEffect, useMemo, useRef, useState } from "react";
import { Info } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getContactForm } from "@/lib/contact-form-fns";
import { daysUntil, nextActionOf } from "@/lib/next-action";
import AssignmentSection from "./AssignmentSection";
import BackStageDialog from "./BackStageDialog";
import { GROUP_TITLES, groupOf, FIELD_KEYS, EMPTY_INQUIRY, formFromView, missingOf, nextStepOf, isFilled, isIndividual, excludedOf, manualRequired } from "@/lib/inquiry";
import { sendBlockers } from "@/lib/availability-rule";
import ClientRequestsBlock from "./ClientRequestsBlock";
import ClientValuesEditor from "./ClientValuesEditor";
import ExtraLecturerConfirmDialog from "./ExtraLecturerConfirmDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { stageByStatus } from "@/lib/stages";
import { FAMILIES, openSectionsOf } from "@/lib/inquiry-stages";
import InquiryHeader from "./InquiryHeader";
import ChecklistGroup from "./ChecklistGroup";
import HeldStep from "./HeldStep";
import InquiryNotesBlock from "./InquiryNotesBlock";
import ConversationNotes from "./ConversationNotes";
import ContextPanel from "./ContextPanel";
import CustomerTreatment from "./CustomerTreatment";
import TreatmentTimeline from "./TreatmentTimeline";
import WorkspaceHeading from "./WorkspaceHeading";
import { treatmentEventsOf } from "@/lib/treatment-history";
import ExecutionSummary from "./ExecutionSummary";
import LecturerSection from "./LecturerSection";
import ClientMatchHint from "./ClientMatchHint";
import ContactReviewAlert from "./ContactReviewAlert";
import useClientMatch from "./useClientMatch";
import useInquiryActions from "./useInquiryActions";
import ActionBar from "./ActionBar";
import ParallelActivity from "./ParallelActivity";
import CancelLectureButton from "@/components/admin/CancelLectureButton";

const GROUP_KEY = {
  "פרטי הלקוח": "client",
  "תוכן ההרצאה": "content",
  "מועד ומיקום": "logistics",
  "קהל ומשתתפים": "audience",
  "פרטי העסקה": "deal",
};

// מרחב העבודה של הפנייה: כותרת ומחוון שלבים, אזור עבודה ראשי מימין ופאנל הקשר משמאל.
// opportunity ריק = פנייה חדשה. כל הנתונים, הפעולות והאימותים — כפי שהיו.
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
  // «המשך» שנלחץ בלי כל האישורים — מציגים חיווי קצר ליד הכפתור, בלי חלון קופץ.
  const [nudge, setNudge] = useState(false);
  // חיווי עדין מתחת למחוון השלבים כשמעבר שלב חסום — במקום הודעה קופצת.
  const [notice, setNotice] = useState("");
  // פתיחה/כיווץ ידני של קבוצות המידע — גובר על ברירת המחדל של השלב.
  const [sectionOverride, setSectionOverride] = useState({});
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
  const approvedCount = (opportunity?.invited || []).filter((r) => r.status === "approved").length;
  // החיווי על מעבר שלב חסום מוסר כשהשלב משתנה.
  useEffect(() => {
    setNotice("");
  }, [stageNum]);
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
      return setNotice("המעבר לשלב הבא נפתח אחרי סימון «השיחה התקיימה»");
    }
    if (n < stageNum) return setBackTo(n);
    if (n === 3 && n > stageNum) {
      if (!complete) return actions.proceed(missing);
      if (!sentCount) {
        setNotice("כדי לעבור לשלב הבא, שלחו קודם בקשת זמינות לפחות למרצה אחד");
        return document.getElementById("lecturers")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setNotice("");
    return actions.setStage(n);
  };
  // חזרה מאושרת לשלב קודם — השרת משחרר שיבוץ כשצריך. בקשות הזמינות והפרטים נשמרים.
  const confirmBack = () => {
    const n = backTo;
    setBackTo(null);
    actions.setStage(n);
  };
  // מחוון דחיפות — נגזר ממועד ההרצאה שכבר קיים בפנייה.
  const urgency = useMemo(() => {
    if (isNew || !form.date || stageNum >= 6) return null;
    const d = daysUntil(form.date);
    if (d < 0) return { label: "המועד עבר", tone: "bg-destructive/10 text-destructive" };
    if (d === 0) return { label: "ההרצאה היום", tone: "bg-board-match-soft text-board-match" };
    if (d <= 3) return { label: `בעוד ${d} ימים`, tone: "bg-board-match-soft text-board-match" };
    return null;
  }, [isNew, form.date, stageNum]);

  const onStep = () => {
    if (step.key === "create") return actions.create();
    if (step.key === "call_done") return actions.callDone();
    if (step.key === "advance") return actions.setStage(3);
    if (step.key === "continue") {
      // לא מתקדמים: מסמנים את השדות החסרים בגלילה עדינה אליהם, בלי חלון קופץ.
      setNudge(true);
      const first = missing[0]?.key && document.getElementById(`field-${missing[0].key}`);
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return actions.proceed(missing);
    }
    if (step.key === "assign") return (document.getElementById("assign") || document.getElementById("lecturers"))?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  // ---- קבוצות המידע: ברירת מחדל לפי שלב, פתיחה ידנית גוברת ----
  const defaults = openSectionsOf(stageNum);
  const attentionKeys = new Set(missing.map((m) => m.key));
  const sectionOpen = (key, extra = false) =>
    key in sectionOverride ? sectionOverride[key] : defaults.includes(key) || !!extra;
  const toggleSection = (key, extra = false) =>
    setSectionOverride((s) => ({ ...s, [key]: !sectionOpen(key, extra) }));
  // קבוצה עם שדה חסר או לא מאושר נשארת פתוחה — מידע שמעכב התקדמות אינו מוסתר.
  const groupAttention = (group) =>
    group.fields.some((f) => !skip.includes(f.key) && (attentionKeys.has(f.key) || (excluded.includes(f.key) && !isFilled(form, f.key))));
  // תצוגה מול עריכה: תמונת מצב בכניסה לעריכה, ושחזור הערכים בביטול — בלי לשנות את מנגנון השמירה.
  const snapshotOf = (keys) => ({
    values: Object.fromEntries(keys.map((k) => [k, form[k]])),
    confirmed: [...confirmed],
  });
  const restoreOf = (snap) => {
    const changed = Object.entries(snap.values).some(([k, v]) => String(form[k] ?? "") !== String(v ?? ""));
    const confChanged = JSON.stringify(confirmed) !== JSON.stringify(snap.confirmed);
    if (!changed && !confChanged) return;
    setForm((p) => ({ ...p, ...snap.values }));
    setConfirmed(snap.confirmed);
    setDirty(true);
    editRef.current += 1;
  };

  const groupProps = (group, variant = "card", tone = FAMILIES.sales) => {
    const key = GROUP_KEY[group.title];
    const attention = groupAttention(group);
    return {
      group, variant, tone, form, confirmed, set, toggle, errors, skip, excluded, attention,
      open: sectionOpen(key, attention),
      onToggle: () => toggleSection(key, attention),
      editable: !isNew,
      onSave: actions.save,
      snapshot: snapshotOf,
      restore: restoreOf,
      extra: {
        orgName: isNew && <ClientMatchHint query={form.orgName} matches={accountMatches} selectedId={accountId} onSelect={pickAccount} onCreateNew={() => setAccountId("new")} />,
        phone: isNew && phoneMatch && <p className="mt-1 text-[12px] text-primary">איש קשר קיים: {phoneMatch.full_name}</p>,
      },
    };
  };

  // ארבע קבוצות המידע ברשת 2×2 בדסקטופ — גובה לפי התוכן, בלי מתיחה. הכותרת בשורת הכותרות המשותפת.
  const fieldsBlock = (
    <section aria-labelledby="order-heading" className="grid items-start gap-3 md:grid-cols-2">
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.client))} />
      <ChecklistGroup
        {...groupProps(groupOf(GROUP_TITLES.content))}
        footer={({ readOnly }) => (
          <div className="mt-0.5">
            <div className="mb-1 text-[12px] font-semibold text-muted-foreground">ערכים חשובים ללקוח</div>
            <ClientValuesEditor value={form.valueIds} onChange={(v) => set("valueIds", v)} readOnly={readOnly} />
          </div>
        )}
      />
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.logistics))} />
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.audience))} />
    </section>
  );
  const lecturersBlock = !isNew && stageNum <= 4 && !opportunity.lecturer ? (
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
      stageNum={stageNum}
      allowAlternatives={opportunity.allowAlternatives}
      waDetails={{ date: form.date, time: form.time, format: form.format, location: form.location }}
    />
  ) : null;
  // שיבוץ כבר רלוונטי משלב 3 כשיש מי שאישר זמינות; משלב 4 תמיד.
  const showAssign = !isNew && stageNum >= 3 && (stageNum >= 4 || approvedCount > 0 || !!opportunity.lecturer);
  const stageBlock = (
    <>
      {showAssign && <AssignmentSection opportunity={opportunity} stageNum={stageNum} />}
      {!isNew && stageNum >= 5 && <ExecutionSummary form={form} />}
    </>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-5 md:px-8">
      <InquiryHeader
        title={(isIndividual(form) ? "" : form.orgName.trim()) || form.contactName.trim() || "פנייה חדשה"}
        topic={form.topic}
        date={form.date}
        time={form.time}
        source={opportunity?.source}
        accountId={opportunity?.accountId}
        stageNum={stageNum}
        onSelectStage={!isNew ? goTo : undefined}
        busy={actions.busy}
        pendingStage={actions.pendingStage}
        urgency={urgency}
      />

      {notice && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-destructive">
          <Info className="h-3.5 w-3.5 shrink-0" /> {notice}
        </p>
      )}

      {/* רשת אחת לשתי העמודות (כ־68% / 32%): שורת כותרות משותפת על אותו קו בסיס,
          ומתחתיה התוכן — הכרטיס הראשון בשתי העמודות מתחיל באותו גובה. */}
      <div className="mt-4 grid items-start gap-x-5 gap-y-2.5 lg:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]">
        <WorkspaceHeading id="order-heading" bar="bg-board-sales" className="text-board-sales lg:col-start-1 lg:row-start-1">
          פרטי ההזמנה
        </WorkspaceHeading>
        <div className="rise-anim min-w-0 space-y-3 lg:col-start-1 lg:row-start-2" style={{ animationDelay: "0.08s" }}>
          {!isNew && <ContactReviewAlert opportunity={opportunity} busy={actions.busy} onResolve={actions.resolveContactReview} />}

          {fieldsBlock}
          {stageBlock}
          {lecturersBlock}

          {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}

          {isNew && (
            <p className="text-[13px] text-muted-foreground">בחירת מרצים ושליחת בקשות זמינות — אחרי פתיחת הפנייה</p>
          )}

          {!isNew && <ClientRequestsBlock formAnswers={opportunity?.formAnswers || []} />}

          {!isNew && (
            <ParallelActivity
              invited={opportunity?.invited || []}
              nameOf={nameOf}
              blockers={stageNum <= 2 ? [] : sendReasons}
            />
          )}

          <ActionBar
            label={step.label}
            stepAction={step.key === "held" && (
              <HeldStep key={opportunity.id} hasLecturer={!!opportunity.lecturer} date={form.date} busy={actions.busy} onConfirm={actions.markHeld} />
            )}
            onStep={onStep}
            busy={actions.busy}
            dirty={dirty}
            onSave={actions.save}
            /* בשלב 1 פרטים חסרים אינם חוסמים — המעבר לבירור תלוי רק בסימון «השיחה התקיימה». */
            hint={
              nudge && missing.length
                ? `כדי להמשיך יש לאשר: ${missing.map((m) => m.label).join(", ")}`
                : !isNew && stageNum >= 2 && missing.length
                  ? `${stageNum === 2 ? "נדרש להשלמה לפני שליחת בקשות זמינות" : "נדרש להשלמה"}: ${missing.map((m) => m.label).join(", ")}`
                  : ""
            }
          />
        </div>

        <WorkspaceHeading id="treatment-heading" bar="bg-primary" className="mt-3 text-primary lg:col-start-2 lg:row-start-1 lg:mt-0">
          ניהול הטיפול
        </WorkspaceHeading>
        <ContextPanel
          className="lg:col-start-2 lg:row-start-2"
          openOf={sectionOpen}
          toggle={toggleSection}
          customer={!isNew && (
            <CustomerTreatment
              contact={opportunity.contact}
              phone={opportunity.contactPhone}
              email={opportunity.contactEmail}
              callCompletedAt={opportunity.callCompletedAt}
            />
          )}
          history={
            <>
              {!isNew && <TreatmentTimeline events={treatmentEventsOf(opportunity)} />}
              <ConversationNotes notes={form.notes} set={set} />
            </>
          }
          deal={<ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.deal), "panel", FAMILIES.match)} label="מחיר ותנאי ההזמנה" />}
          clientNotes={<InquiryNotesBlock clientNotes={form.clientNotes} set={set} />}
          saveState={isNew ? null : actions.saveState}
          cancel={!isNew && stageNum < 6 ? <CancelLectureButton opportunityId={opportunity.id} invitedCount={sentCount} /> : null}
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