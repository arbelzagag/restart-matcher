import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSaveInquiry, adminInquiryStage, adminSendInquiryRequests, adminCancelInvite, adminAnswerAltDate, adminResolveContactReview, adminResendDate, adminReaskLecturers, adminMarkNotHeld, adminSetClientPayment } from "@/lib/inquiry-fns";
import { adminReleaseAssignment } from "@/lib/release-fns";
import { adminRecordAnswer, adminClearRecordedAnswer } from "@/lib/answer-fns";
import { createInquiry } from "@/lib/create-inquiry";
import { inquiryErrorsOf, opportunityPatchOf, manualRequired, intakeErrorsOf, formatErrorsOf, isFilled, FIELD_KEYS, formFromView } from "@/lib/inquiry";
import { stageByNum } from "@/lib/stages";
import { isDateChange } from "@/lib/answer-reasons";
import { actionErrorText } from "@/lib/action-error";
import { fillWaTemplate, waValuesOf } from "@/lib/whatsapp-template";

const firstError = (errors) => Object.values(errors || {})[0];

// כל הפעולות של עמוד הפנייה: שמירה, השיחה התקיימה, שינוי שלב, שליחה למרצים.
// onInvalid(errors) — פתיחה ידנית שנכשלה: המסך עובר לשדה החסר הראשון (בלי חלון חוסם).
// monday: פנייה חדשה מפריט ב-Monday ({ board, itemId }) — בשמירה הפריט מקושר אליה (החלטה 18).
export default function useInquiryActions({ opportunity, form, confirmed, setErrors, setDirty, dirty, match, onInvalid, monday = null }) {
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();
  const [busy, setBusy] = useState(null);
  const [pendingStage, setPendingStage] = useState(null);
  const [waQueue, setWaQueue] = useState(null);
  const id = opportunity?.id;
  // המועד השמור — תאריך שעבר או שעה מחוץ ל-08:00–23:00 נחסמים רק כשהמועד משתנה.
  const savedSlot = opportunity ? formFromView(opportunity) : null;

  const run = async (key, fn) => {
    setBusy(key);
    try { return await fn(); }
    catch (e) { toast.error("הפעולה נכשלה", { description: actionErrorText(e) }); return false; }
    finally { setBusy(null); }
  };

  const failWith = (title, errors) => {
    const mapped = inquiryErrorsOf(errors);
    setErrors(mapped);
    toast.error(title, { description: firstError(mapped) });
    return false;
  };

  // verify — מפתחות הקבוצה שנשמרה במפורש: הפרטים המלאים בה מאומתים בשרת.
  // patch — פרטים שהושלמו מחוץ לטופס (חלון השיבוץ), נשמרים באותה שמירה ובאותם אימותים.
  // שינוי של תאריך או שעה שכבר נקבעו: לפני השמירה שואלים מי ביקש (חובה, לדוחות). ביטול — לא שומרים.
  const [dateReasonAsk, setDateReasonAsk] = useState(null);
  const saveNow = async (conf = confirmed, verify = [], patch = null, dateChangeReason = undefined) => {
    const data = patch ? { ...form, ...patch } : form;
    const format = formatErrorsOf(data, savedSlot);
    if (Object.keys(format).length) {
      setErrors(format);
      toast.error("השמירה נכשלה", { description: firstError(format) });
      return false;
    }
    if (!dateChangeReason && savedSlot && isDateChange(savedSlot, data)) {
      return new Promise((resolve) => setDateReasonAsk({
        from: savedSlot, to: data,
        answer: async (reason) => {
          setDateReasonAsk(null);
          resolve(reason ? await saveNow(conf, verify, patch, reason) : false);
        },
      }));
    }
    setErrors({});
    const res = await adminSaveInquiry({ data: { id, form: { ...data, confirmed: conf, verify }, ...(dateChangeReason ? { dateChangeReason } : {}) } });
    if (!res?.ok) return failWith("השמירה נכשלה", res?.errors);
    if (res.warning) toast.warning(res.warning);
    setDirty(false);
    await reload();
    return true;
  };

  // שמירה אוטומטית אחרי הפסקת הקלדה: בלי הודעות קופצות, רק מצב שמירה.
  // עריכה שנעשתה בזמן השמירה נשארת «לא שמורה» ולא נדרסת ברענון.
  const [saveState, setSaveState] = useState(null);
  const beginEdit = () => setSaveState((state) => (state === "saving" ? state : null));
  const autoSave = async (editRef) => {
    const format = formatErrorsOf(form, savedSlot);
    if (Object.keys(format).length) {
      setErrors(format);
      return setSaveState("error");
    }
    // מועד ששונה מחכה ל״מי ביקש״ — נשמר רק בשמירת הקבוצה, לא בשמירה האוטומטית.
    if (savedSlot && isDateChange(savedSlot, form)) return setSaveState(null);
    const version = editRef.current;
    setSaveState("saving");
    const res = await adminSaveInquiry({ data: { id, form: { ...form, confirmed } } }).catch(() => null);
    if (!res?.ok) return setSaveState("error");
    if (editRef.current !== version) return;
    setDirty(false);
    await reload();
    setSaveState("saved");
  };

  // verify (אופציונלי) — שמירת קבוצה מתוך מצב העריכה שלה.
  const save = (verify) => run("save", async () => (await saveNow(confirmed, Array.isArray(verify) ? verify : [])) && toast.success("הפרטים נשמרו"));

  // «המשך» כשיש פרטים פתוחים: יש שינויים — שומרים, והחיוויים מתעדכנים מהנתונים השמורים.
  // אין שינויים — מסמנים בדיוק מה פתוח, בלי חלון קופץ.
  const proceed = (missing) => run("continue", async () => {
    if (dirty) return (await saveNow()) && false;
    setErrors(Object.fromEntries(missing.map((m) => [m.key, isFilled(form, m.key) ? "לאימות — «אימות הפרטים» בכותרת הקבוצה" : "נדרש להשלמה"])));
    return false;
  });

  const create = () => run("create", async () => {
    const intakeRequired = manualRequired(form);
    const missing = { ...formatErrorsOf(form), ...intakeErrorsOf(form, intakeRequired) };
    if (Object.keys(missing).length) {
      setErrors(missing);
      onInvalid?.(missing);
      return false;
    }
    const res = await createInquiry({
      form: { ...form, participants: "" }, complete: false, selectedAccountId: match.accountId, selectedContactId: null,
      // פנייה שהמנהל פותח ידנית: כל פרט מלא נחשב מאושר.
      phoneMatch: match.phoneMatch, extra: { ...opportunityPatchOf(form, FIELD_KEYS), intake_required_fields: intakeRequired },
      monday: monday ? { ...monday, origin: window.location.origin } : null,
    });
    if (!res.ok) {
      setErrors(res.fieldErrors || {});
      onInvalid?.(res.fieldErrors || {});
      toast.error(res.title, { description: firstError(res.fieldErrors || res.errors) });
      return false;
    }
    if (res.monday && !res.monday.ok) toast.warning("הפנייה נפתחה, אבל הפריט ב-Monday לא קושר", { description: res.monday.error });
    else toast.success(res.monday?.ok ? "הפנייה נפתחה וקושרה לפריט ב-Monday" : "הפנייה נפתחה");
    setDirty(false);
    await reload();
    navigate({ to: "/inquiries/$id", params: { id: String(res.opportunityId) }, replace: true });
  });

  // השלב שאליו עוברים כרגע — להצגת מחוון טעינה בסרגל השלבים.
  const stage = (action, n, conf) => run(action === "call_done" ? "call_done" : n === 3 ? "advance" : "stage", async () => {
    setPendingStage(action === "call_done" ? 2 : n);
    try {
      // הפרטים נשמרים תמיד לפני מעבר שלב — ערך שהמנהל הזין מאושר בשמירה הזו.
      if (!(await saveNow(conf))) return false;
      const res = await adminInquiryStage({ data: { id, action, stage: n } });
      if (!res?.ok) return failWith("השלב לא עודכן", res?.errors);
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
      if (!res?.ok) {
        const error = firstError(res?.errors);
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

  // ההרצאה לא התקיימה — הסיבה נשמרת והפנייה נסגרת (אפשר לפתוח מחדש). אותה פעולה כמו בלוח.
  const markNotHeld = (reason, note) => run("not_held", async () => {
    if (dirty && !(await saveNow())) return { ok: false };
    const res = await adminMarkNotHeld({ data: { id, reason, ...(note?.trim() ? { note: note.trim() } : {}) } });
    if (!res?.ok) {
      const error = firstError(res?.errors);
      toast.error("הסימון לא נשמר", { description: error });
      return { ok: false, error };
    }
    toast.success("ההרצאה סומנה כלא התקיימה, והפנייה נסגרה");
    await reload();
    return { ok: true };
  });

  // התשלום התקבל (או ביטול סימון שגוי). מחזיר { ok, errors } לתצוגה ליד השדות.
  const setPayment = (payload) => run("payment", async () => {
    const res = await adminSetClientPayment({ data: { id, ...payload } });
    if (!res?.ok) {
      toast.error("התשלום לא נשמר", { description: firstError(res?.errors) });
      return res;
    }
    toast.success(payload.received ? "התשלום נשמר" : "סימון התשלום בוטל");
    await reload();
    return res;
  });

  const send = (lecturerIds, waTemplate, override = false) => run("send", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminSendInquiryRequests({ data: { id, lecturerIds, override } });
    if (!res?.ok) return failWith("הבקשות לא נשלחו", res?.errors);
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

  const cancelInvite = (checkId) => run("cancel_invite", async () => {
    const res = await adminCancelInvite({ data: { checkId } });
    if (!res?.ok) return failWith("הבקשה לא בוטלה", res?.errors);
    toast.success("הבקשה בוטלה והוסרה אצל המרצה");
    await reload();
    return true;
  });

  // תיעוד תשובה בשם מרצה (שיחה, וואטסאפ, פגישה) — גם ״שיבוץ ישיר״ למרצה שלא קיבל בקשה.
  const recordAnswer = ({ lecturerId, outcome, channel, date, time, declineReason, declineNote }) => run("record_answer", async () => {
    if (dirty && !(await saveNow())) return false;
    const why = declineReason ? { declineReason, ...(declineNote ? { declineNote } : {}) } : {};
    const res = await adminRecordAnswer({ data: { opportunityId: id, lecturerId, outcome, channel, confirmed: true, ...(date && time ? { date, time } : {}), ...why } });
    if (!res?.ok) return failWith("התשובה לא נשמרה", res?.errors);
    if (res.warning) toast.warning(res.warning);
    toast.success(outcome === "available" ? "נרשם: יש זמינות במועד" : "נרשם: אין זמינות במועד");
    await reload();
    return true;
  });

  // ביטול סימון שניר תיעד בטעות — לפני שיבוץ.
  const clearRecordedAnswer = (checkId) => run("record_answer", async () => {
    const res = await adminClearRecordedAnswer({ data: { checkId } });
    if (!res?.ok) return failWith("הסימון לא בוטל", res?.errors);
    toast.success("הסימון בוטל");
    await reload();
    return true;
  });

  // מועד חלופי שהמרצה הציע: אישור (המועד מתעדכן והמרצה זמין) או מועד נגדי (בקשה חוזרת למרצה).
  const answerAltDate = (checkId, decision, date, time) => run("alt_date", async () => {
    const res = await adminAnswerAltDate({ data: { checkId, decision, date, time } });
    if (!res?.ok) return failWith("המועד לא עודכן", res?.errors);
    toast.success(decision === "accept" ? "המועד אושר ועודכן בפנייה, אפשר לשבץ את המרצה" : "המועד הנגדי נשלח למרצה");
    await reload();
    return true;
  });

  // שליחת המועד הנוכחי לאישור — למי שקיבל בקשה עם מועד פתוח או ענה על מועד קודם.
  const resendDate = () => run("resend_date", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminResendDate({ data: { id } });
    if (!res?.ok) return failWith("המועד לא נשלח", res?.errors);
    res.failed.forEach((f) => toast.error(f.message));
    toast.success(res.sent === 1 ? "המועד נשלח לאישור המרצה" : `המועד נשלח לאישור ${res.sent} מרצים`, {
      description: "הבקשה מופיעה אצלם כבקשת זמינות רגילה עם המועד",
    });
    await reload();
    return true;
  });

  // לשאול שוב את מי שאמר ״זמין״ לפני שיבוץ שבוטל — הבקשה שלהם נפתחת מחדש עם המועד הנוכחי.
  const reask = () => run("reask", async () => {
    const res = await adminReaskLecturers({ data: { id } });
    if (!res?.ok) return failWith("הבקשה לא נשלחה", res?.errors);
    res.failed.forEach((f) => toast.error(f.message));
    toast.success(res.sent === 1 ? "נשאל מרצה אחד אם עדיין זמין" : `נשאלו ${res.sent} מרצים אם עדיין זמינים`, {
      description: "הבקשה חוזרת אצלם לראש הרשימה עם התווית ״חיפוש מחדש״",
    });
    await reload();
    return true;
  });

  // ביטול שיבוץ / החלפת מרצה — עם סיבה והודעה למרצה. מחזיר { ok, closed } לחלון.
  const releaseAssignment = (payload) => run("release", async () => {
    const res = await adminReleaseAssignment({ data: { id, ...payload } });
    if (!res?.ok) {
      toast.error("השיבוץ לא בוטל", { description: firstError(res?.errors) });
      return { ok: false };
    }
    toast.success(`השיבוץ בוטל, הפנייה ב״${stageByNum(res.stage).label}״`, { description: res.lecturerGone ? "המרצה נמחק מהמערכת, לכן לא נשלחה לו הודעה" : "המרצה קיבל הודעה במערכת" });
    res.warnings.forEach((w) => toast.warning(w));
    await reload();
    return res;
  });

  // פונה שמשויך לארגון אחר: העברת איש הקשר לארגון של הפנייה, או השארת השיוך הקיים.
  const resolveContactReview = (action) => run("contact_review", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminResolveContactReview({ data: { id, action } });
    if (!res?.ok) return failWith("איש הקשר לא עודכן", res?.errors);
    toast.success(action === "move" ? "איש הקשר הועבר לארגון הזה וקושר לפנייה" : "השיוך הקיים נשאר, פרטי הפונה שמורים בפנייה");
    await reload();
    return true;
  });

  // תור וואטסאפ — שם המרצה מוחלף לכל מרצה בנפרד; שאר המשתנים מפרטי הפנייה.
  const openWhatsApp = (lecturers, waTemplate) => {
    // הקישור נשאר כמשתנה ומתמלא לכל מרצה בנפרד — קישור ישיר לבקשה שלו.
    const message = fillWaTemplate(waTemplate, waValuesOf(form, "{{שם_מרצה}}", null));
    setWaQueue({ lecturers, message, origin: window.location.origin });
  };

  // שמירת פרטים מחלון השיבוץ — מחזירה האם נשמרו, כדי שהשיבוץ יתבצע רק אחרי שמירה מוצלחת.
  const saveDetails = (patch) => run("save", () => saveNow(confirmed, Object.keys(patch), patch));

  return { dateReasonAsk, reask, releaseAssignment, saveDetails, saveState, beginEdit, autoSave, busy, pendingStage, waQueue, closeWaQueue: () => setWaQueue(null), openWhatsApp, cancelInvite, recordAnswer, clearRecordedAnswer, answerAltDate, resendDate, resolveContactReview, save, proceed, create, markHeld, markNotHeld, setPayment, callDone: () => stage("call_done"), setStage: (n, conf) => stage("set", n, conf), send };
}