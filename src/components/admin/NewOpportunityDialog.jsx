import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2, Search, Check, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { EMPTY_FORM, REQUIRED_TO_CREATE, missingOf } from "@/lib/new-inquiry";
import { createInquiry } from "@/lib/create-inquiry";
import { toast } from "sonner";
import StagePills from "./new-inquiry/StagePills";
import StageCard from "./new-inquiry/StageCard";
import InquiryFields from "./new-inquiry/InquiryFields";
import InquiryNotes from "./new-inquiry/InquiryNotes";
import NextStepBar from "./new-inquiry/NextStepBar";
import MatchStep from "./new-inquiry/MatchStep";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function NewOpportunityDialog({ open, onClose }) {
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [phoneMatchAccounts, setPhoneMatchAccounts] = useState([]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setForm(EMPTY_FORM);
    setErrors({});
    setSelectedAccountId(null);
    setSelectedContactId(null);
    setLoading(true);
    Promise.all([base44.entities.Account.filter({}, { limit: 500 }), base44.entities.Contact.filter({}, { limit: 500 })]).then(([accs, cons]) => {
      setAccounts(rowsOf(accs));
      setContacts(rowsOf(cons));
      setLoading(false);
    });
  }, [open]);

  const accountMatches = useMemo(() => {
    const q = form.orgName.trim().toLowerCase();
    if (!q) return [];
    return accounts.filter((a) => (a.account_name || "").toLowerCase().includes(q)).slice(0, 5);
  }, [form.orgName, accounts]);

  const phoneMatch = useMemo(() => {
    const digits = form.phone.replace(/\D/g, "");
    if (!digits) return null;
    const last9 = digits.slice(-9);
    return contacts.find((c) => c.phone && (c.phone.replace(/\D/g, "").endsWith(last9))) || null;
  }, [form.phone, contacts]);

  useEffect(() => {
    if (!phoneMatch) { setPhoneMatchAccounts([]); return; }
    base44.entities.ContactAccount.filter({ contact_id: phoneMatch.id }, { limit: 20 }).then((r) => {
      const ids = rowsOf(r).map((l) => l.account_id);
      setPhoneMatchAccounts(accounts.filter((a) => ids.includes(a.id)));
    });
  }, [phoneMatch, accounts]);

  const missing = missingOf(form);
  const missingKeys = new Set(missing.map((m) => m.key));
  const canContinue = REQUIRED_TO_CREATE.every((k) => form[k].trim());
  const complete = missing.length === 0;

  const set = (key, val) => {
    setForm((p) => ({ ...p, [key]: val }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSave = async (asComplete) => {
    setSaving(asComplete ? "complete" : "draft");
    setErrors({});
    const res = await createInquiry({ form, complete: asComplete, selectedAccountId, selectedContactId, phoneMatch })
      .catch((e) => ({ ok: false, title: "השמירה נכשלה", errors: { _form: e.message } }));
    setSaving(null);
    if (!res.ok) {
      setErrors(res.fieldErrors || {});
      if (res.fieldErrors && Object.keys(res.fieldErrors).some((k) => k !== "_form")) setStep(1);
      toast.error(res.title, { description: Object.values(res.fieldErrors || res.errors || {})[0] });
      return;
    }
    toast.success(asComplete ? "הפנייה נפתחה ועברה לבירור ומחיר" : "הפנייה נשמרה כטיוטה");
    await reload();
    onClose();
    navigate({ to: "/opportunities/$id", params: { id: String(res.opportunityId) } });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-[780px] overflow-y-auto p-0" dir="rtl">
        <DialogHeader className="space-y-3 border-b border-border px-6 pb-4 pt-6 text-right">
          <DialogTitle className="text-right text-[24px] font-bold">{form.orgName.trim() || "פנייה חדשה"}</DialogTitle>
          <DialogDescription className="text-right text-[14px]">
            {step === 1 ? "פתיחת תיק פנייה: ממלאים את מה שידוע מהשיחה. אפשר לשמור טיוטה ולהשלים אחר כך." : "בדיקה אם הלקוח ואיש הקשר כבר קיימים במערכת."}
          </DialogDescription>
          <StagePills current={1} />
        </DialogHeader>

        <div className="space-y-5 px-6 pb-6 pt-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-[15px] text-muted-foreground">
              <Loader2 className="ml-2 h-5 w-5 animate-spin text-primary" /> טוען נתונים…
            </div>
          ) : step === 1 ? (
            <>
              <StageCard missing={missing} />
              <InquiryFields form={form} set={set} missingKeys={missingKeys} errors={errors} />
              <InquiryNotes value={form.notes} onChange={(v) => set("notes", v)} error={errors.notes} />
              <NextStepBar
                title="זיהוי לקוח ואיש קשר"
                hint={canContinue ? "נבדוק אם הלקוח כבר קיים, ואז נשמור את הפנייה" : "כדי להמשיך יש למלא שם ארגון וטלפון"}
              >
                <button type="button" onClick={() => setStep(2)} disabled={!canContinue} className="btn-primary">
                  <Search className="h-4 w-4" /> המשך לזיהוי לקוח
                </button>
              </NextStepBar>
            </>
          ) : (
            <>
              <MatchStep
                orgName={form.orgName}
                accountMatches={accountMatches}
                selectedAccountId={selectedAccountId}
                setSelectedAccountId={setSelectedAccountId}
                phoneMatch={phoneMatch}
                phoneMatchAccounts={phoneMatchAccounts}
                selectedContactId={selectedContactId}
                setSelectedContactId={setSelectedContactId}
              />
              {errors._form && <p className="text-[13px] font-medium text-destructive">{errors._form}</p>}
              <NextStepBar
                title={complete ? "פתיחת התיק ← בירור ומחיר" : "שמירה כטיוטה ← נשארת פנייה חדשה"}
                hint={complete ? "כל הפרטים לשלב הזה הושלמו" : `חסר: ${missing.map((m) => m.label).join(", ")}`}
              >
                <button type="button" onClick={() => setStep(1)} disabled={!!saving} className="btn-ghost">חזרה</button>
                {complete && (
                  <button type="button" onClick={() => handleSave(false)} disabled={!!saving} className="btn-ghost">
                    {saving === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} טיוטה
                  </button>
                )}
                <button type="button" onClick={() => handleSave(complete)} disabled={!!saving} className="btn-primary">
                  {saving === (complete ? "complete" : "draft") ? <Loader2 className="h-4 w-4 animate-spin" /> : complete ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                  {complete ? "פתיחת התיק" : "שמירת טיוטה"}
                </button>
              </NextStepBar>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default NewOpportunityDialog;