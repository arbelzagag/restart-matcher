import { useEffect, useMemo, useRef, useState } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { getContactForm } from "@/lib/contact-form-fns";
import { daysUntil, nextActionOf } from "@/lib/next-action";
import AssignmentSection, { assignmentTitle } from "./AssignmentSection";
import BackStageDialog from "./BackStageDialog";
import ReleaseAssignmentDialog from "./ReleaseAssignmentDialog";
import { GROUPS, GROUP_TITLES, groupOf, FIELD_KEYS, EMPTY_INQUIRY, formFromView, missingOf, nextStepOf, isFilled, isIndividual, excludedOf, manualRequired, assignMissingOf, requiredKeys, ASSIGN_ONLY_KEYS } from "@/lib/inquiry";
import { sendBlockers, splitMissing } from "@/lib/availability-rule";
import ClientRequestsBlock from "./ClientRequestsBlock";
import ClientValuesEditor from "./ClientValuesEditor";
import ExtraLecturerConfirmDialog from "./ExtraLecturerConfirmDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { stageByStatus } from "@/lib/stages";
import { FAMILIES, openSectionsOf } from "@/lib/inquiry-stages";
import { treatmentEventsOf } from "@/lib/treatment-history";
import InquiryHeader from "./InquiryHeader";
import ChecklistGroup from "./ChecklistGroup";
import HeldStep from "./HeldStep";
import InquiryNotesBlock from "./InquiryNotesBlock";
import ConversationNotes from "./ConversationNotes";
import ContextPanel from "./ContextPanel";
import CustomerTreatment from "./CustomerTreatment";
import CustomerContactActions from "./CustomerContactActions";
import WorkspaceHeading from "./WorkspaceHeading";
import MissingFieldsHint from "./MissingFieldsHint";
import CompletedLectureSummary from "./CompletedLectureSummary";
import AssignmentHistory from "./AssignmentHistory";
import OriginalFormLink from "./OriginalFormLink";
import PlannedLecture from "./PlannedLecture";
import AssignmentCelebration from "./AssignmentCelebration";
import EditDetailsButton from "./EditDetailsButton";
import LecturerSection from "./LecturerSection";
import ClientMatchHint from "./ClientMatchHint";
import ContactReviewAlert from "./ContactReviewAlert";
import useClientMatch from "./useClientMatch";
import useInquiryActions from "./useInquiryActions";
import NextStep from "./NextStep";
import ParallelActivity from "./ParallelActivity";
import CancelLectureButton from "@/components/admin/CancelLectureButton";

// הבחירה בלשונית המרצים נשמרת לפנייה בזיכרון הכרטיסייה (sessionStorage) — נמחקת כשהכרטיסייה נסגרת.
const pickKey = (id) => `inquiry-pick:${id}`;
function readPick(id) {
  if (!id || typeof window === "undefined") return null;
  try {
    const v = JSON.parse(window.sessionStorage.getItem(pickKey(id)) || "null");
    return v && Array.isArray(v.selected) ? v : null;
  } catch {
    return null;
  }
}
function writePick(id, value) {
  try {
    window.sessionStorage.setItem(pickKey(id), JSON.stringify(value));
  } catch {
    /* זיכרון הדפדפן לא זמין — הבחירה פשוט לא תישמר */
  }
}
import ClosedInquiryNotice from "./ClosedInquiryNotice";

const GROUP_KEY = {
  "פרטי הלקוח": "client",
  "תוכן ההרצאה": "content",
  "מועד ומיקום": "logistics",
  "קהל ומשתתפים": "audience",
  "פרטי העסקה": "deal",
};
// הקבוצה שאליה שייך כל פרט — לפתיחה ולמיקוד כשלוחצים על פרט חסר.
const GROUP_OF_FIELD = { ...Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, GROUP_KEY[g.title]]))), valueIds: "content" };

// מרחב העבודה של הפנייה: כותרת ומחוון שלבים, אזור עבודה ראשי מימין ופאנל ניהול הטיפול משמאל.
// opportunity ריק = פנייה חדשה. כל הנתונים, הפעולות והאימותים — כפי שהיו.
export default function InquiryWorkspace({ opportunity }) {
  const isNew = !opportunity;
  const [form, setForm] = useState(() => (opportunity ? formFromView(opportunity) : EMPTY_INQUIRY));
  const [confirmed, setConfirmed] = useState(() => opportunity?.confirmedFields || []);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [selected, setSelected] = useState([]);
  // חריגה מפורשת של ניר: שליחה למרות שחסרים תאריך, שעה או מחיר. לא נשמר — חל רק על השליחה הבאה.
  const [sendOverride, setSendOverride] = useState(false);
  const [accountId, setAccountId] = useState(null);
  const [pendingSend, setPendingSend] = useState(null);
  const [backTo, setBackTo] = useState(null);
  // חלון ביטול השיבוץ (החלפת מרצה) — גם כשמנסים לחזור אחורה בזמן שיש מרצה משובץ.
  const [releasing, setReleasing] = useState(false);
  // חיווי עדין מתחת למחוון השלבים כשמעבר שלב חסום — במקום הודעה קופצת.
  const [notice, setNotice] = useState("");
  // פתיחה/כיווץ ידני של קבוצות המידע — גובר על ברירת המחדל של השלב.
  const [sectionOverride, setSectionOverride] = useState({});
  // לשונית שנבחרה ידנית במרכז המרצים — נשמרת גם כשהנתונים מתרעננים. null = ברירת המחדל של השלב.
  const [lecturerView, setLecturerView] = useState(null);
  // בקשת עריכה לקבוצת פרטים מסוימת (מכרטיס ההרצאה המתוכננת) — n עולה בכל בקשה.
  const [editRequest, setEditRequest] = useState(null);
  // רגע השיבוץ: תוצאת שיבוץ שהושלם עכשיו — מציגה את כרטיס ההצלחה עד היציאה מהפנייה.
  const [celebration, setCelebration] = useState(null);
  const { lecturers } = useOpportunityStore();
  // שמות הערכים שנבחרו כעת בטופס — לחישוב המלצות המרצים בזמן אמת.
  const { data: catalog } = useQuery({ queryKey: ["contact-form-options"], queryFn: () => getContactForm(), staleTime: 5 * 60 * 1000 });
  const valueNames = useMemo(() => {
    const byId = new Map((catalog?.values || []).map((v) => [v.id, v.name]));
    return catalog ? (form.valueIds || []).map((id) => byId.get(id) || `#${id}`) : opportunity?.valueNames || [];
  }, [catalog, form.valueIds, opportunity?.valueNames]);
  const { accountMatches, phoneMatch, contactOf } = useClientMatch(form, isNew);
  const actions = useInquiryActions({
    opportunity, form, confirmed, setErrors, setDirty, dirty,
    match: { accountId: accountId === "new" ? null : accountId, phoneMatch },
    // פתיחה ידנית שנכשלה: מעבר לשדה הראשון שדורש תיקון, לפי סדר הטופס.
    onInvalid: (errs) => {
      const key = [...FIELD_KEYS, "valueIds"].find((k) => errs[k]);
      if (key) focusField(key);
    },
  });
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
  // חזרה מכרטיס מרצה (באותה כרטיסייה) — הבחירה והלשונית שהיו נשמרות בדפדפן לפנייה הזו, וחוזרות כמו שהיו.
  useEffect(() => {
    const sentIds = new Set((opportunity?.invited || []).map((r) => r.lecturerId));
    const kept = readPick(opportunity?.id);
    setSelected((kept ? kept.selected : opportunity?.preferred || []).filter((id) => !sentIds.has(id)));
    setLecturerView(kept?.view || null);
    setCelebration(null);
  }, [opportunity?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (opportunity?.id) writePick(opportunity.id, { selected, view: lecturerView });
  }, [opportunity?.id, selected, lecturerView]);

  // אישור נקבע בשרת בשמירה: ערך שהמנהל הזין או עדכן מאושר אוטומטית. ריקון הערך מבטל את האישור.
  const set = (key, val) => {
    const now = String(val ?? "").trim() !== "";
    setForm((p) => ({ ...p, [key]: val }));
    if (key === "orgName") setAccountId(null);
    if (FIELD_KEYS.includes(key) && !now) setConfirmed((c) => c.filter((k) => k !== key));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
    editRef.current += 1;
    if (key === "notes") queueAutoSave(800);
  };
  const toggleLecturer = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  // שדות החובה של מסלול הקליטה — מחוץ לצ׳קליסט ולמונה.
  const excluded = excludedOf(isNew ? manualRequired(form) : opportunity.intakeRequired);
  const missing = missingOf(form, confirmed, excluded);
  const complete = missing.length === 0;
  // נדרשים רק לפני השיבוץ הסופי — מוצגים משלב בדיקת הזמינות ועד השיבוץ.
  const assignMissing = !isNew && [3, 4].includes(stageByStatus(opportunity.status).num) ? assignMissingOf(form) : [];
  // אותה מדיניות שליחה שהשרת אוכף — הסיבות שמונעות שליחת בקשות זמינות.
  const blockArgs = isNew ? null : {
    assigned: !!opportunity.lecturer,
    callCompletedAt: opportunity.callCompletedAt,
    salesStatus: opportunity.salesStatus,
    operationalStatus: opportunity.opStatus,
  };
  // תאריך, שעה ומחיר — ניתנים לחריגה מפורשת; כל חסר אחר חוסם תמיד.
  const { soft: softMissing, hard: hardMissing } = splitMissing(missing);
  // החריגה מוצעת רק כשאין שום חסימה אחרת מלבד תאריך, שעה או מחיר.
  const overrideLabels = !isNew && softMissing.length && sendBlockers({ ...blockArgs, missingLabels: hardMissing.map((m) => m.label) }).length === 0
    ? softMissing.map((m) => m.label) : [];
  const overriding = sendOverride && overrideLabels.length > 0;
  const counted = overriding ? hardMissing : missing;
  const sendReasons = isNew ? [] : sendBlockers({ ...blockArgs, missingLabels: counted.map((m) => m.label) });
  // ליד כפתור השליחה: אותן סיבות בדיוק, אבל רשימת הפרטים עצמה מוצגת פעם אחת — בסרגל הפעולה.
  const sendReasonsShort = isNew ? [] : sendBlockers({
    ...blockArgs,
    missingLabels: counted.length ? [counted.length === 1 ? "פרט אחד בפרטי ההזמנה" : `${counted.length} פרטים בפרטי ההזמנה`] : [],
  });
  const canSend = sendReasons.length === 0;
  const stageNum = isNew ? 1 : stageByStatus(opportunity.status).num;
  // הרצאה שהתקיימה: המסך לסיכום, צפייה ותיעוד — רכיבי העבודה התפעוליים מוסתרים (תצוגה בלבד, שום נתון אינו נמחק).
  // פנייה שנסגרה (בוטלה / לא התקיימה) מוצגת לצפייה כמו הרצאה שהתקיימה, אבל לא נספרת ולא מסומנת כ״התקיימה״.
  const closed = !isNew && opportunity.boardState === "closed";
  const completed = !isNew && (stageNum === 6 || closed);
  const sentCount = (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").length;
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
    ? { key: "assign", title: later?.action || "ההרצאה התקיימה", desc: later?.desc || "אפשר לעדכן את מספר המשתתפים בפועל", label: stageNum === 4 ? null : "למרצים ולשיבוץ" }
    : nextStepOf({ isNew, stageNum, complete, sentCount, selectedCount: selected.length, missingLabels: missing.map((m) => m.label) });
  const skip = [...(form.format === "virtual" ? ["location"] : []), ...(isIndividual(form) ? ["orgName"] : [])];

  // מעבר לפרט חסר: פתיחת הקבוצה שלו, גלילה אליו ומיקוד, עם הדגשה רגעית.
  const focusField = (key) => {
    const groupKey = GROUP_OF_FIELD[key];
    if (groupKey) setSectionOverride((s) => ({ ...s, [groupKey]: true }));
    setTimeout(() => {
      const el = document.getElementById(`field-${key}`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      (el.querySelector("input, textarea, select, button") || el).focus({ preventScroll: true });
      el.classList.add("field-flash");
      setTimeout(() => el.classList.remove("field-flash"), 1600);
    }, 60);
  };

  // מעבר שלב ידני (סרגל או קודם/הבא): אחורה תמיד; קדימה לממתינה לתשובות רק כשהכל אושר ונשלחו בקשות.
  const goTo = (n) => {
    if (n === stageNum) return;
    // הרצאה שהתקיימה: הסרגל לתצוגת התהליך — אין חזרה חופשית לשלבים 1–4.
    if (completed && n < 5) return;
    if (stageNum === 1 && n >= 2 && !opportunity.callCompletedAt) {
      return setNotice("המעבר לשלב הבא נפתח אחרי סימון «השיחה התקיימה»");
    }
    // חזרה אחורה עם מרצה משובץ: קודם ביטול שיבוץ מפורש (סיבה והודעה למרצה), ומשם אפשר להמשיך אחורה.
    if (n < stageNum && opportunity.lecturer && n <= 4) return setReleasing(true);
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
    setCelebration(null);
    actions.setStage(n);
  };
  // מחוון דחיפות — נגזר ממועד ההרצאה שכבר קיים בפנייה.
  const urgency = useMemo(() => {
    if (isNew || closed || !form.date || stageNum >= 6) return null;
    const d = daysUntil(form.date);
    if (d < 0) return { label: "המועד עבר", tone: "bg-signal-urgent/10 text-signal-urgent" };
    if (d === 0) return { label: "ההרצאה היום", tone: "bg-signal-urgent/10 text-signal-urgent" };
    if (d <= 3) return { label: `בעוד ${d} ימים`, tone: "bg-signal-urgent/10 text-signal-urgent" };
    return null;
  }, [isNew, closed, form.date, stageNum]);

  const onStep = () => {
    if (step.key === "create") return actions.create();
    if (step.key === "call_done") return actions.callDone();
    if (step.key === "advance") return actions.setStage(3);
    if (step.key === "continue") {
      // לא מתקדמים: עוברים לפרט הפתוח הראשון ומסמנים את הפתוחים, בלי חלון קופץ.
      if (missing[0]) focusField(missing[0].key);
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
  // אחרי שליחה שנשמרה בפועל — מעבר לבקשות הזמינות כדי לראות את מה שנשלח.
  const doSend = (ids) => actions.send(ids, null, overriding).then((ok) => {
    if (!ok) return ok;
    setSendOverride(false);
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    setLecturerView("requests");
    return ok;
  });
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
  const lecturerOf = (id) => lecturers.find((l) => l.id === id);
  const nameOf = (id) => lecturerOf(id)?.name || "מרצה";

  // ---- קבוצות המידע: ברירת מחדל לפי שלב, פתיחה ידנית גוברת ----
  const defaults = openSectionsOf(stageNum);
  const attentionKeys = new Set([...missing, ...assignMissing].map((m) => m.key));
  const sectionOpen = (key, extra = false) =>
    key in sectionOverride ? sectionOverride[key] : defaults.includes(key) || !!extra;
  const toggleSection = (key, extra = false) =>
    setSectionOverride((s) => ({ ...s, [key]: !sectionOpen(key, extra) }));
  // פתיחת קבוצת פרטים קיימת במצב עריכה, וגלילה אליה — אותו טופס ואותה שמירה.
  const editGroup = (key) => {
    setSectionOverride((s) => ({ ...s, [key]: true }));
    setEditRequest((r) => ({ key, n: (r?.n || 0) + 1 }));
    setTimeout(() => document.getElementById(`group-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  // קבוצה עם שדה חסר או לא מאושר נשארת פתוחה — מידע שמעכב התקדמות אינו מוסתר.
  const groupAttention = (group) =>
    group.fields.some((f) => !skip.includes(f.key) && (attentionKeys.has(f.key) || (excluded.includes(f.key) && !isFilled(form, f.key)))) ||
    // הערכים מוצגים בקבוצת התוכן — חסרים בהם פותחים אותה.
    (group.title === GROUP_TITLES.content && attentionKeys.has("valueIds"));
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

  // כוכבית = מה שעוד נדרש לצעד הבא בשלב הנוכחי (ולא ״חובה לתמיד״): עד השליחה — פרטי השליחה,
  // בבדיקת זמינות ובשיבוץ — גם מה שנדרש לשיבוץ, ומהשיבוץ והלאה — בלי כוכביות. פרט שמולא ואושר — בלי כוכבית.
  const neededKeys = isNew || completed || stageNum >= 5 ? [] : [
    ...requiredKeys(form, excluded), "valueIds",
    ...(stageNum >= 3 ? ASSIGN_ONLY_KEYS : []),
  ];

  const groupProps = (group, variant = "card", tone = FAMILIES.sales) => {
    const key = GROUP_KEY[group.title];
    // בהרצאה שהתקיימה אין דרישות השלמה — הקבוצות מכווצות כברירת מחדל ולא נפתחות בגלל פרט פתוח.
    const attention = !completed && groupAttention(group);
    return {
      group, variant, tone, form, confirmed, set, errors, skip, excluded, attention, completed,
      hidePreview: completed && key !== "client",
      open: sectionOpen(key, attention),
      onToggle: () => toggleSection(key, attention),
      editable: !isNew,
      editSignal: editRequest?.key === key ? editRequest.n : 0,
      anchorId: `group-${key}`,
      // פנייה חדשה: כוכבית רק על פרטי הלקוח הנדרשים לפתיחה; יתר הפרטים ללא סימון חובה.
      starKeys: isNew ? manualRequired(form) : null,
      neededKeys: isNew ? null : neededKeys,
      onSave: actions.save,
      snapshot: snapshotOf,
      restore: restoreOf,
      extra: {
        orgName: isNew && <ClientMatchHint query={form.orgName} matches={accountMatches} selectedId={accountId} onSelect={pickAccount} onCreateNew={() => setAccountId("new")} />,
        phone: isNew && phoneMatch && <p className="mt-1 text-[12px] text-primary">איש קשר קיים: {phoneMatch.full_name}</p>,
      },
    };
  };

  // קבוצת תוכן ההרצאה — עם הערכים והבקשות מהלקוח. משמשת גם בטופס הפתיחה וגם בטור הימני.
  const contentGroup = (
        <ChecklistGroup
          {...groupProps(groupOf(GROUP_TITLES.content))}
          extraKeys={["valueIds", "clientNotes"]}
          footer={({ readOnly }) => (
            <div className="mt-0.5 space-y-2.5">
              <div id="field-valueIds" tabIndex={-1} className="scroll-mt-24 rounded-md focus:outline-none">
                <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
                  ערכים חשובים ללקוח
                  {/* חובה: לפחות ערך אחד — בפתיחה ועד השליחה למרצים. */}
                  {(isNew || (neededKeys.includes("valueIds") && !(form.valueIds || []).length)) && (
                    <span aria-hidden="true" className="-ms-0.5 text-[13px] font-bold leading-none text-destructive/80">*</span>
                  )}
                </div>
                <ClientValuesEditor value={form.valueIds} onChange={(v) => set("valueIds", v)} readOnly={readOnly} />
                {errors.valueIds && <p className="mt-1 text-[12px] font-medium text-destructive">{errors.valueIds}</p>}
              </div>
              <InquiryNotesBlock clientNotes={form.clientNotes} set={set} readOnly={readOnly} />
            </div>
          )}
        />
  );

  // פרטי ההזמנה בשתי עמודות עצמאיות (בלי חללים בין שורות): לקוח ומועד · תוכן ההרצאה וקהל, זה לצד זה.
  const fieldsBlock = (
    <div className="grid items-start gap-3 md:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <ChecklistGroup
          {...groupProps(groupOf(GROUP_TITLES.client))}
          actions={!isNew && <CustomerContactActions name={opportunity.contact} phone={opportunity.contactPhone} email={opportunity.contactEmail} />}
        />
        <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.logistics))} />
      </div>
      <div className="min-w-0 space-y-3">
        {contentGroup}
        <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.audience))} />
      </div>
    </div>
  );
  // שינוי שלא נשמר במועד או במיקום — אישורי הזמינות ניתנו למועד השמור, ולכן השיבוץ ממתין לשמירה.
  const savedView = isNew ? null : formFromView(opportunity);
  const scheduleDirty = !isNew && dirty && ["date", "time", "format", "location"].some((k) => String(form[k] ?? "") !== String(savedView[k] ?? ""));
  const lecturersBlock = !isNew && !closed && stageNum <= 4 && !opportunity.lecturer ? (
    <LecturerSection
      opportunity={opportunity}
      valueNames={valueNames}
      selected={selected}
      toggle={toggleLecturer}
      onSend={send}
      onCancelInvite={(checkId, lecturerId) => actions.cancelInvite(checkId).then((ok) => ok && setSelected((s) => s.filter((x) => x !== lecturerId)))}
      onAltDate={actions.answerAltDate}
      onRecordAnswer={actions.recordAnswer}
      onClearAnswer={actions.clearRecordedAnswer}
      onResendDate={actions.resendDate}
      canSend={canSend}
      blockers={sendReasonsShort}
      override={{ labels: overrideLabels, on: overriding, set: setSendOverride, openDate: !isFilled(form, "date") || !isFilled(form, "time") }}
      busy={actions.busy}
      stageNum={stageNum}
      allowAlternatives={opportunity.allowAlternatives}
      view={lecturerView}
      onView={setLecturerView}
      waDetails={{ date: form.date, time: form.time, format: form.format, location: form.location }}
      editor={{ form, scheduleDirty, saveDetails: actions.saveDetails }}
      onAssigned={setCelebration}
    />
  ) : null;
  // לפני השיבוץ הבחירה והשיבוץ נעשים במרכז המרצים; אזור השיבוץ מציג את המרצה שנבחר (ומשלב 5).
  const showAssign = !isNew && (!!opportunity.lecturer || stageNum >= 5);

  // אזורי העבודה לפי השלב: בירור — פרטי ההזמנה קודם; בדיקת זמינות ושיבוץ — מרכז המרצים;
  // מתוכננת — השיבוץ ופרטי הביצוע; התקיימה — פרטי ההרצאה שהתקיימה. כותרת הראשון בשורת הכותרות המשותפת.
  const orderArea = {
    key: "order", title: "פרטי ההזמנה", tone: "sales", body: fieldsBlock,
    action: completed && <OriginalFormLink answers={opportunity.formAnswers || []} />,
  };
  // מרכז עבודה אחד לבחירה, לבקשות ולשיבוץ — הכותרת לפי השלב.
  const lecturersArea = lecturersBlock && { key: "lecturers", title: stageNum === 4 ? "שיבוץ מרצה" : "התאמת מרצים וזמינות", tone: "match", body: lecturersBlock };
  // החלפת מרצה — חלון ביטול השיבוץ. פתיחה או סגירה של החלון אינן משנות את השיבוץ.
  const replaceLecturer = () => setReleasing(true);
  // אחרי ביטול: המרצים שבחרו לפנות אליהם שוב מסומנים לשליחה, ומרכז המרצים עובר לבחירת מרצים.
  const pickAgain = (ids) => {
    setCelebration(null);
    setSelected((s) => [...new Set([...s, ...ids])]);
    setLecturerView("candidates");
  };
  // שלב 5: המרצה המשובץ ופרטי הביצוע במרכז עבודה אחד, בירוק של תפעול וביצוע.
  const assignArea = showAssign && !completed && (stageNum === 5 && celebration
    ? {
        key: "assign", title: "הרצאה מתוכננת", tone: "ops",
        body: <AssignmentCelebration opportunity={opportunity} form={form} lecturer={lecturerOf(opportunity.lecturer)} outcome={celebration} onReplace={replaceLecturer} />,
      }
    : stageNum === 5
    ? {
        key: "assign", title: assignmentTitle(stageNum), tone: "ops",
        action: <EditDetailsButton onClick={() => editGroup("logistics")} />,
        body: <PlannedLecture opportunity={opportunity} form={form} lecturer={lecturerOf(opportunity.lecturer)} onEdit={editGroup} onReplace={replaceLecturer} scheduleDirty={scheduleDirty} />,
      }
    : {
        key: "assign", title: assignmentTitle(stageNum), tone: "match",
        body: <AssignmentSection opportunity={opportunity} stageNum={stageNum} onReplace={replaceLecturer} />,
      });
  const heldArea = completed && !closed && {
    key: "held", title: "פרטי ההרצאה שהתקיימה", tone: "ops",
    body: <CompletedLectureSummary opportunity={opportunity} form={form} lecturer={lecturerOf(opportunity.lecturer)} />,
  };
  const historyArea = completed && (opportunity.invited || []).some((r) => r.sendStatus !== "draft") && {
    key: "assign-history",
    body: <AssignmentHistory invited={opportunity.invited} assignedId={opportunity.lecturer} lecturerOf={lecturerOf} />,
  };
  const [first, ...rest] = (
    isNew || stageNum <= 2
      ? [orderArea, lecturersArea]
      : completed
      ? [heldArea, orderArea, historyArea]
      : [assignArea, lecturersArea, orderArea]
  ).filter(Boolean);

  // מה שנדרש לפני הפעולה הבאה — פעם אחת, ליד הפעולה, וכל פרט לחיץ.
  // בשלב 1 פרטים חסרים אינם חוסמים (המעבר תלוי בסימון «השיחה התקיימה»); בהרצאה שהתקיימה אין דרישות.
  // בבדיקת זמינות ובשיבוץ — גם מה שנדרש רק לפני השיבוץ הסופי (מספר משתתפים, קהל יעד).
  const hintFields = missing.length ? missing : assignMissing;
  const hint = !isNew && stageNum >= 2 && !completed && hintFields.length > 0 && (
    <MissingFieldsHint
      prefix={stageNum === 2 ? "לפני שליחת בקשות זמינות נדרש להשלים" : missing.length ? "נדרש להשלמה" : "לפני שיבוץ סופי נדרש להשלים"}
      fields={hintFields}
      onPick={focusField}
    />
  );

  // הצעד הבא — בקצה סרגל השלבים. בשלב 5 אישור הביצוע נפתח בתוך אזור העבודה (HeldStep), ולכן בסרגל רק שורת המצב.
  const nextStep = !completed && (
    <NextStep
      label={step.key === "held" ? null : step.label}
      onStep={onStep}
      busy={actions.busy}
      hint={hint}
      note={step.desc}
      dirty={dirty}
      onSave={actions.save}
    />
  );
  const headerContact = isNew ? null : { name: opportunity.contact, phone: opportunity.contactPhone, email: opportunity.contactEmail };

  // צד ימין: הלקוח, פרטי ההרצאה, ומחיר ותשלום — אותן קבוצות, אותו טופס ואותה שמירה, בכרטיסים זה מתחת לזה.
  const detailsColumn = !isNew && (
    <div className="min-w-0 space-y-3">
      {completed && <div className="flex justify-end px-1"><OriginalFormLink answers={opportunity.formAnswers || []} /></div>}
      <ChecklistGroup
        {...groupProps(groupOf(GROUP_TITLES.client))}
        actions={<CustomerContactActions name={opportunity.contact} phone={opportunity.contactPhone} email={opportunity.contactEmail} />}
      />
      {contentGroup}
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.logistics))} />
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.audience))} />
      <ChecklistGroup {...groupProps(groupOf(GROUP_TITLES.deal), "card", FAMILIES.match)} label="מחיר ותשלום" />
    </div>
  );
  // באמצע: העבודה של השלב. פנייה חדשה — טופס הפתיחה המלא, כמו קודם.
  const workAreas = (isNew ? [orderArea] : [first, ...rest].filter((a) => a && a.key !== "order"));
  const [lead, ...others] = workAreas;

  return (
    <div className="mx-auto max-w-[1640px] px-5 py-5 md:px-8">
      <InquiryHeader
        title={(isIndividual(form) ? "" : form.orgName.trim()) || form.contactName.trim() || "פנייה חדשה"}
        date={form.date}
        time={form.time}
        accountId={opportunity?.accountId}
        contact={headerContact}
        stageNum={stageNum}
        onSelectStage={!isNew && !closed ? goTo : undefined}
        closedNotice={closed && <ClosedInquiryNotice opportunity={opportunity} />}
        lockBefore={completed ? 5 : 0}
        busy={actions.busy}
        pendingStage={actions.pendingStage}
        urgency={urgency}
        format={form.format}
        location={form.location}
        nextStep={nextStep}
      />

      {notice && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-destructive">
          <Info className="h-3.5 w-3.5 shrink-0" /> {notice}
        </p>
      )}

      {/* שלושה טורים קבועים, כמו בעמוד רשומה ב־Salesforce: כרטיסים לבנים על רקע העמוד, כל כרטיס בגובה התוכן שלו.
          מימין הלקוח ופרטי ההרצאה · באמצע העבודה של השלב · משמאל ניהול הטיפול, שנשאר מול העיניים בגלילה. */}
      <div className={cn("mt-4 grid items-start gap-5", isNew ? "lg:grid-cols-[minmax(0,1fr)_320px]" : "xl:grid-cols-[320px_minmax(0,1fr)_310px]")}>
        {detailsColumn && <div className="order-2 xl:order-1">{detailsColumn}</div>}

        <div className={cn("rise-anim min-w-0 space-y-3", !isNew && "order-1 xl:order-2")} style={{ animationDelay: "0.08s" }}>
          {!isNew && <ContactReviewAlert opportunity={opportunity} busy={actions.busy} onResolve={actions.resolveContactReview} />}

          {lead && (
            <section aria-labelledby={lead.title ? `${lead.key}-heading` : undefined} className="space-y-2.5">
              {lead.title && (
                <WorkspaceHeading id={`${lead.key}-heading`} tone={lead.tone} action={lead.action}>
                  {lead.title}
                </WorkspaceHeading>
              )}
              {lead.body}
            </section>
          )}
          {others.map((area) => (
            <section key={area.key} aria-labelledby={area.title ? `${area.key}-heading` : undefined} className="space-y-2.5 pt-1.5">
              {area.title && (
                <WorkspaceHeading id={`${area.key}-heading`} tone={area.tone} action={area.action}>
                  {area.title}
                </WorkspaceHeading>
              )}
              {area.body}
            </section>
          ))}

          {step.key === "held" && !completed && (
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <HeldStep key={opportunity.id} hasLecturer={!!opportunity.lecturer} date={form.date} busy={actions.busy} onConfirm={actions.markHeld} />
            </div>
          )}

          {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}

          {isNew && (
            <>
              <p className="text-[13px] text-muted-foreground">בחירת מרצים ושליחת בקשות זמינות — אחרי פתיחת הפנייה</p>
              <NextStep label={step.label} onStep={onStep} busy={actions.busy} dirty={false} />
            </>
          )}

          {/* בהרצאה שהתקיימה הטופס המקורי נפתח מהקישור שמעל פרטי ההזמנה. */}
          {!isNew && !completed && <ClientRequestsBlock formAnswers={opportunity?.formAnswers || []} />}

          {/* אחרי שיבוץ סופי בקשות הזמינות אינן פעילות לטיפול — הרשומות וההיסטוריה נשמרות. */}
          {!isNew && !completed && stageNum < 5 && <ParallelActivity invited={opportunity?.invited || []} nameOf={nameOf} />}
        </div>

        <div className={cn("min-w-0 space-y-2.5 xl:sticky xl:top-4", !isNew && "order-3")}>
          <WorkspaceHeading id="treatment-heading" tone="primary">
            ניהול הטיפול
          </WorkspaceHeading>
          <ContextPanel
            openOf={sectionOpen}
            toggle={toggleSection}
            completed={completed}
            contact={
              <CustomerTreatment opportunityId={opportunity?.id} events={isNew ? [] : treatmentEventsOf(opportunity)}>
                <ConversationNotes notes={form.notes} set={set} />
              </CustomerTreatment>
            }
            saveState={isNew ? null : actions.saveState}
            cancel={!isNew && !closed && stageNum < 6 ? <CancelLectureButton opportunityId={opportunity.id} invitedCount={sentCount} assigned={!!opportunity.lecturer} /> : null}
          />
        </div>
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
      <BackStageDialog current={stageNum} target={backTo} clearsAttendees={stageNum === 6} onConfirm={confirmBack} onCancel={() => setBackTo(null)} />
      {!isNew && (
        <ReleaseAssignmentDialog
          open={releasing}
          onClose={() => setReleasing(false)}
          lecturer={lecturerOf(opportunity.lecturer)}
          org={opportunity.org}
          date={form.date}
          onRelease={(payload) => actions.releaseAssignment(payload).then((res) => { if (res?.ok) setCelebration(null); return res; })}
          onPick={pickAgain}
        />
      )}
    </div>
  );
}