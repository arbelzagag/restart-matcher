import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSaveInquiry, adminInquiryStage, adminSendInquiryRequests } from "@/lib/inquiry-fns";
import { createInquiry } from "@/lib/create-inquiry";
import { inquiryErrorsOf, opportunityPatchOf } from "@/lib/inquiry";
import { stageByNum } from "@/lib/stages";
import { openWhatsAppBulk } from "@/lib/summons";

const firstError = (errors) => Object.values(errors || {})[0];

// כל הפעולות של עמוד הפנייה: שמירה, השיחה התקיימה, שינוי שלב, שליחה למרצים.
export default function useInquiryActions({ opportunity, form, confirmed, setErrors, setDirty, dirty, match }) {
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();
  const [busy, setBusy] = useState(null);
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

  const saveNow = async () => {
    setErrors({});
    const res = await adminSaveInquiry({ data: { id, form: { ...form, confirmed } } });
    if (res?.ok === false) return failWith("השמירה נכשלה", res.errors);
    setDirty(false);
    await reload();
    return true;
  };

  const save = () => run("save", async () => (await saveNow()) && toast.success("הפרטים נשמרו"));

  const create = () => run("create", async () => {
    if (!form.orgName.trim() || !(form.phone.trim() || form.email.trim())) {
      setErrors({ orgName: !form.orgName.trim() ? "שם הארגון נדרש לפתיחת פנייה" : undefined, phone: "טלפון או אימייל נדרשים לפתיחת פנייה" });
      return false;
    }
    const res = await createInquiry({
      form: { ...form, participants: "" }, complete: false, selectedAccountId: match.accountId, selectedContactId: null,
      phoneMatch: match.phoneMatch, extra: opportunityPatchOf(form, confirmed),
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

  const stage = (action, n) => run(action === "call_done" ? "call_done" : n === 3 ? "advance" : "stage", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminInquiryStage({ data: { id, action, stage: n } });
    if (res?.ok === false) return failWith("השלב לא עודכן", res.errors);
    toast.success(`הפנייה עברה ל״${stageByNum(res.stage).label}״`);
    await reload();
  });

  const send = (lecturerIds, withWhatsApp) => run("send", async () => {
    if (dirty && !(await saveNow())) return false;
    const res = await adminSendInquiryRequests({ data: { id, lecturerIds } });
    if (res?.ok === false) return failWith("הבקשות לא נשלחו", res.errors);
    res.failed.forEach((f) => toast.error(`${f.name}: ${f.message}`));
    if (res.sent.length) toast.success(`נשלחו ${res.sent.length} בקשות זמינות`, { description: "הפנייה ממתינה לתשובות מרצים" });
    await reload();
    if (withWhatsApp && res.sent.length) {
      const link = `${window.location.origin}/lecturer/requests`;
      await openWhatsAppBulk(res.sent, `שלום {{שם_מרצה}}, מחכה לך בקשת זמינות חדשה להרצאה באפליקציית RESTART. אפשר להיכנס ולהשיב כאן: ${link}`);
    }
    return true;
  });

  return { busy, save, create, callDone: () => stage("call_done"), setStage: (n) => stage("set", n), send };
}