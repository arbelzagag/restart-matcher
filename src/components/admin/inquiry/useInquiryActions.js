import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSaveInquiry, adminInquiryStage, adminSendInquiryRequests, adminCancelInvite, adminAnswerAltDate, adminResolveContactReview, adminNudgeLecturers } from "@/lib/inquiry-fns";
import { createInquiry } from "@/lib/create-inquiry";
import { inquiryErrorsOf, opportunityPatchOf, manualRequired, intakeErrorsOf, formatErrorsOf } from "@/lib/inquiry";
import { stageByNum } from "@/lib/stages";
import { fillWaTemplate, waValuesOf } from "@/lib/whatsapp-template";

const firstError = (errors) => Object.values(errors || {})[0];

// כל הפעולות של עמוד הפנייה: שמירה, השיחה התקיימה, שינוי שלב, שליחה למרצים.
export default function useInquiryActions({ opportunity, form, confirmed, setErrors, setDirty, dirty, match }) {
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();
  const [busy, setBusy] = useState(null);
  const [pendingStage, setPendingStage] = useState(null);
  const [waQueue, setWaQueue] = useState(null);
  const [nudgeBusyId, setNudgeBusyId] = useState(null);
  const id = opportunity?.id;

  const run = async (key, fn) => {
    setBusy(key);
    try { return await fn(); }
    catch (e) { toast.error("הפעולה נכשלה", { description: e.message }); return false; }
    finally { setBusy(null); }
  };

  const failWith = (title, errors) => {
    const mapped = inquiryErrorsOf(errors);
    setErrors(mapped);
    toast.error(title, { description: firstError(mapped) });
    return false;
  };

  const saveNow = async (conf = confirmed) => {
    const format = formatErrorsOf(form);
    if (Object.keys(format).length) {
      setErrors(format);
      toast.error("השמירה נכשלה", { description: firstError(format) });
      return false;
    }
    setErrors({});
    const res = await adminSaveInquiry({ data: { id, form: { ...form, confirmed: conf } } });
    if (res?.ok === false) return failWith("השמירה נכשלה", res.errors);
    setDirty(false);
    await reload();
    return true;
  };

  // שמירה אוטומטית אחרי הפסקת הקלדה: בלי הודעות קופצות, רק מצב שמירה.
  // עריכה שנעשתה בזמן השמירה נשארת «לא שמורה» ולא נדרסת ברענון.
  const [saveState, setSaveState] = useState(null);
  const beginEdit = () => setSaveState((state) => (state === "saving" ? state : null));
  const autoSave = async (editRef) => {
    const format = formatErrorsOf(form);
    if (Object.keys(format).length) {
      setErrors(format);
      return setSaveState("error");
    }
    const version = editRef.current;
    setSaveState("saving");
    const res = await adminSaveInquiry({ data: { id, form: { ...form, confirmed } } }).catch(() => null);
    if (!res || res.ok === false) return setSaveState("error");
    if (editRef.current !== version) return;
    setDirty(false);
    await reload();
    setSaveState("saved");
  };

  const save = () => run("save", async () => (await saveNow()) && toast.success("הפרטים נשמרו"));

  // «המשך» כשחסר אישור V: שומרים (רק אם יש שינויים), נשארים בשלב ומסמנים בדיוק מה חסר.
  const proceed = (missing) => run("continue", async () => {
    if (dirty && !(await saveNow())) return false;
    setErrors(Object.fromEntries(missing.map((m) => [m.key, "יש לאשר (V) כדי להמשיך"])));
    toast(dirty ? "הפרטים נשמרו · עוד לא עוברים לשלב הבא" : "עוד לא עוברים לשלב הבא", { description: `חסר אישור V: ${missing.map((m) => m.label).join(", ")}` });
    return false;
  });

  const create = () => run("create", async () => {
    const intakeRequired = manualRequired(form);
    const missing = { ...formatErrorsOf(form), ...intakeErrorsOf(form, intakeRequired) };
    if (Object.keys(missing).length) {
      setErrors(missing);
      toast.error("עוד לא אפשר לפתוח את הפנייה", { description: Object.values(missing).join(" · ") });
      return false;
    }
    const res = await createInquiry({
      form: { ...form, participants: "" }, complete: false, selectedAccountId: match.accountId, selectedContactId: null,
      phoneMatch: match.phoneMatch, extra: { ...opportunityPatchOf(form, confirmed), intake_required_fields: intakeRequired },
    });
    if (!res.ok) {
      setErrors(res.fieldErrors || {});
      toast.error(res.title, { description: firstError(res.fieldErrors || res.errors) });
      return false;
    }
    toast.success("הפנייה נפתחה");
    setDirty(false);
    await reload();
    navigate({ to: "/inquiries/$id", params: { id: String(res.opportunityId) }, replace: true });
  });

  // השלב שאליו עוברים כרגע — להצגת מחוון טעינה בסרגל השלבים.
  const stage = (action, n, conf) => run(action === "call_done" ? "call_done" : n === 3 ? "advance" : "stage", async () => {
    setPendingStage(action === "call_done" ? 2 : n);
    try {
      // הפרטים וסימוני ה-V נשמרים תמיד לפני מעבר שלב — ערך בלי V נשאר לא מאושר.
      if (!(await saveNow(conf))) return false;
      const res = await adminInquiryStage({ data: { id, action, stage: n } });
      if (res?.ok === false) return failWith("השלב לא עודכן", res.errors);
      toast.success(`הפנייה עברה ל״${stageByNum(res.stage).label}״`);
      await reload();
    } finally {
      setPendingStage(null);
    }
  });

  // אישור שההרצאה התקיימה (שלב 6) עם מספר המשתתפים בפועל. מחזיר { ok, error } לתצוגה ליד השדה.
  const markHeld = (attendees) => run("held", async () => {
    setPendingStage(6);
    try {
      if (!(await saveNow())) return { ok: false };
      const res = await adminInquiryStage({ data: { id, action: "set", stage: 6, actual_attendees: attendees } });
      if (res?.ok === false) {
        const error = firstError(res.errors);
        toast.error("ההרצאה לא סומנה כהתקיימה", { description: error });
        return { ok: false, error };
      }
      toast.success("ההרצאה סומנה כהתקיימה");
      await reload();
      return { ok: true };
    } finally {
      setPendingStage(null);
    }
  });

  const send = (lecturerIds, waTemplate) => run("send", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminSendInquiryRequests({ data: { id, lecturerIds } });
    if (res?.ok === false) return failWith("הבקשות לא נשלחו", res.errors);
    res.failed.forEach((f) => toast.error(`${f.name}: ${f.message}`));
    if (res.sent.length) {
      const noApp = res.sent.filter((s) => !s.inApp).map((s) => s.name);
      toast.success(res.sent.length > 1 ? `נשלחו ${res.sent.length} בקשות זמינות` : "בקשת הזמינות נשלחה", {
        description: noApp.length ? `הבקשה מופיעה באפליקציה של המרצים, ל־${noApp.join(", ")} עוד אין משתמש באפליקציה` : "הבקשה מופיעה למרצים באפליקציה",
      });
    }
    await reload();
    if (waTemplate && res.sent.length) openWhatsApp(res.sent, waTemplate);
    return true;
  });

  const nudge = (lecturerIds) => run("nudge", async () => {
    setNudgeBusyId(lecturerIds[0]);
    try {
      const res = await adminNudgeLecturers({ data: { id, lecturerIds } });
      if (res?.ok === false) return failWith("הנדנוד לא נשלח", res.errors);
      const quiet = (res.nudged || []).filter((n) => !n.inApp).map((n) => n.name);
      toast.success("התזכורת מוצגת למרצה", {
        description: quiet.length ? `ל־${quiet.join(", ")} אין משתמש באפליקציה — אפשר גם לפתוח וואטסאפ` : "המרצה רואה «תזכורת מניר» בפניות אליו",
      });
      await reload();
      return true;
    } finally {
      setNudgeBusyId(null);
    }
  });

  const cancelInvite = (checkId) => run("cancel_invite", async () => {
    const res = await adminCancelInvite({ data: { checkId } });
    if (res?.ok === false) return failWith("הבקשה לא בוטלה", res.errors);
    toast.success("הבקשה בוטלה והוסרה אצל המרצה");
    await reload();
    return true;
  });

  // מועד חלופי שהמרצה הציע: אישור (המועד מתעדכן והמרצה זמין) או מועד נגדי (בקשה חוזרת למרצה).
  const answerAltDate = (checkId, decision, date, time) => run("alt_date", async () => {
    const res = await adminAnswerAltDate({ data: { checkId, decision, date, time } });
    if (res?.ok === false) return failWith("המועד לא עודכן", res.errors);
    toast.success(decision === "accept" ? "המועד אושר ועודכן בפנייה, אפשר לשבץ את המרצה" : "המועד הנגדי נשלח למרצה");
    await reload();
    return true;
  });

  // פונה שמשויך לארגון אחר: העברת איש הקשר לארגון של הפנייה, או השארת השיוך הקיים.
  const resolveContactReview = (action) => run("contact_review", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminResolveContactReview({ data: { id, action } });
    if (res?.ok === false) return failWith("איש הקשר לא עודכן", res.errors);
    toast.success(action === "move" ? "איש הקשר הועבר לארגון הזה וקושר לפנייה" : "השיוך הקיים נשאר, פרטי הפונה שמורים בפנייה");
    await reload();
    return true;
  });

  // תור וואטסאפ — שם המרצה מוחלף לכל מרצה בנפרד; שאר המשתנים מפרטי הפנייה.
  const openWhatsApp = (lecturers, waTemplate) => {
    const message = fillWaTemplate(waTemplate, waValuesOf(form, "{{שם_מרצה}}", window.location.origin));
    setWaQueue({ lecturers, message });
  };

  return { saveState, beginEdit, autoSave, busy, pendingStage, waQueue, closeWaQueue: () => setWaQueue(null), openWhatsApp, cancelInvite, answerAltDate, resolveContactReview, nudge, nudgeBusyId, save, proceed, create, markHeld, callDone: () => stage("call_done"), setStage: (n, conf) => stage("set", n, conf), send };
}