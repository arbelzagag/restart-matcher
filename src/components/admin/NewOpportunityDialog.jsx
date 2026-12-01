import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, Check, Plus, AlertCircle, ChevronRight, Building2, User, Phone } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { normalizePhone, isEmpty } from "@/lib/schema/fields";
import { toast } from "sonner";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const EMPTY_FORM = { orgName: "", contactName: "", phone: "", topic: "", date: "", time: "", location: "", audience: "", participants: "" };

export function NewOpportunityDialog({ open, onClose }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedContactId, setSelectedContactId] = useState(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setForm(EMPTY_FORM);
    setSelectedAccountId(null);
    setSelectedContactId(null);
    setLoading(true);
    Promise.all([
      base44.entities.Account.filter({}, { limit: 500 }),
      base44.entities.Contact.filter({}, { limit: 500 }),
    ]).then(([accs, cons]) => {
      setAccounts(rowsOf(accs));
      setContacts(rowsOf(cons));
      setLoading(false);
    });
  }, [open]);

  // התאמת לקוחות לפי שם
  const accountMatches = useMemo(() => {
    const q = form.orgName.trim().toLowerCase();
    if (!q) return [];
    return accounts.filter((a) => (a.account_name || "").toLowerCase().includes(q)).slice(0, 5);
  }, [form.orgName, accounts]);

  // התאמת איש קשר לפי טלפון
  const phoneMatch = useMemo(() => {
    const raw = form.phone.trim();
    if (!raw) return null;
    const digits = raw.replace(/\D/g, "");
    const last9 = digits.slice(-9);
    return contacts.find((c) => {
      if (!c.phone) return false;
      const cDigits = c.phone.replace(/\D/g, "");
      return cDigits.endsWith(last9) || cDigits === digits;
    }) || null;
  }, [form.phone, contacts]);

  // באיזה לקוח איש הקשר שנמצא משויך
  const phoneMatchAccount = useMemo(() => {
    if (!phoneMatch) return null;
    return accounts.find((a) => a.id === phoneMatch.id) || null; // not how — need ContactAccount
  }, [phoneMatch, accounts]);

  // טעינת שיוכי איש הקשר שנמצא
  const [phoneMatchAccounts, setPhoneMatchAccounts] = useState([]);
  useEffect(() => {
    if (!phoneMatch) { setPhoneMatchAccounts([]); return; }
    base44.entities.ContactAccount.filter({ contact_id: phoneMatch.id }, { limit: 20 })
      .then((r) => {
        const links = rowsOf(r);
        const accIds = links.map((l) => l.account_id);
        setPhoneMatchAccounts(accounts.filter((a) => accIds.includes(a.id)));
      });
  }, [phoneMatch, accounts]);

  const canSearch = form.orgName.trim() && form.phone.trim();

  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      let accountId = selectedAccountId;
      let contactId = selectedContactId === "new" ? null : selectedContactId || (phoneMatch ? phoneMatch.id : null);

      // 1. יצירת לקוח אם צריך
      if (!accountId) {
        const res = await adminSaveRecord({ data: { entity: "Account", data: { account_name: form.orgName.trim() } } });
        if (!res.ok) { toast.error("שגיאה ביצירת לקוח", { description: Object.values(res.errors || {})[0] }); setSaving(false); return; }
        accountId = res.record.id;
      }

      // 2. יצירת איש קשר אם צריך
      if (!contactId) {
        const contactName = form.contactName.trim() || form.orgName.trim();
        const res = await adminSaveRecord({ data: { entity: "Contact", data: { full_name: contactName, phone: form.phone.trim() } } });
        if (!res.ok) { toast.error("שגיאה ביצירת איש קשר", { description: Object.values(res.errors || {})[0] }); setSaving(false); return; }
        contactId = res.record.id;
      }

      // 3. שיוך איש קשר ללקוח אם לא קיים
      const existingLinks = rowsOf(await base44.entities.ContactAccount.filter({ contact_id: contactId, account_id: accountId }, { limit: 10 }));
      if (!existingLinks.length) {
        let res = await adminSaveRecord({ data: { entity: "ContactAccount", data: { contact_id: contactId, account_id: accountId, contact_account_status: "current" } } });
        if (!res.ok) {
          res = await adminSaveRecord({ data: { entity: "ContactAccount", data: { contact_id: contactId, account_id: accountId, contact_account_status: "historical" } } });
        }
        if (!res.ok) { toast.error("שגיאה בשיוך איש קשר ללקוח", { description: Object.values(res.errors || {})[0] }); setSaving(false); return; }
      }

      // 4. יצירת פנייה
      const oppData = {
        account_id: accountId,
        requester_contact_id: contactId,
        opportunity_title: form.topic.trim() || form.orgName.trim(),
        requested_topic: form.topic.trim() || null,
        requested_date: form.date || null,
        requested_time: form.time || null,
        requested_location: form.location.trim() || null,
        audience_description: form.audience.trim() || null,
        estimated_attendees: form.participants ? Number(form.participants) : null,
        inquiry_source: "phone",
      };
      const res = await adminSaveRecord({ data: { entity: "Opportunity", data: oppData } });
      if (!res.ok) { toast.error("שגיאה ביצירת פנייה", { description: Object.values(res.errors || {})[0] }); setSaving(false); return; }

      toast.success("הפנייה נוצרה בהצלחה");
      setSaving(false);
      onClose();
      navigate({ to: "/accounts/$accountId", params: { accountId } });
    } catch (e) {
      toast.error("שגיאה בשמירה", { description: e.message });
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px] max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right text-[20px]">פנייה חדשה</DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="mr-2 text-[15px] text-muted-foreground">טוען נתונים…</span>
          </div>
        )}

        {!loading && step === 1 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-[13px] text-blue-800">
              מלא את פרטי הפנייה. לאחר מכן המערכת תחפש לקוחות ואנשי קשר קיימים לפי שם הארגון ומספר הטלפון.
            </div>
            <div className="space-y-3">
              <Field label="שם הארגון / הלקוח" required>
                <Input value={form.orgName} onChange={(e) => set("orgName", e.target.value)} placeholder="לדוגמה: עמותת רסטארט" className="h-9" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="טלפון איש הקשר" required>
                  <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="050-1234567" className="h-9" dir="ltr" />
                </Field>
                <Field label="שם איש הקשר">
                  <Input value={form.contactName} onChange={(e) => set("contactName", e.target.value)} placeholder="אופציונלי" className="h-9" />
                </Field>
              </div>
              <Field label="נושא ההרצאה">
                <Input value={form.topic} onChange={(e) => set("topic", e.target.value)} placeholder="לדוגמה: שיקום וחוסן" className="h-9" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="תאריך">
                  <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className="h-9" />
                </Field>
                <Field label="שעה">
                  <Input type="time" value={form.time} onChange={(e) => set("time", e.target.value)} className="h-9" />
                </Field>
              </div>
              <Field label="מיקום">
                <Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="כתובת או אזור" className="h-9" />
              </Field>
              <Field label="תיאור קהל">
                <Input value={form.audience} onChange={(e) => set("audience", e.target.value)} placeholder="לדוגמה: סטודנטים, עובדים" className="h-9" />
              </Field>
              <Field label="מספר משתתפים">
                <Input type="number" value={form.participants} onChange={(e) => set("participants", e.target.value)} placeholder="50" className="h-9" />
              </Field>
            </div>
            <button onClick={() => canSearch && setStep(2)} disabled={!canSearch} className="btn-primary w-full">
              <Search className="h-4 w-4" /> חיפוש ושיוך
            </button>
          </div>
        )}

        {!loading && step === 2 && (
          <div className="space-y-5">
            {/* התאמות לקוח */}
            <Section icon={Building2} title="זיהוי לקוח">
              {accountMatches.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-[14px] text-muted-foreground">
                  לא נמצא לקוח קיים. ייווצר לקוח חדש: <b>{form.orgName}</b>
                </div>
              ) : (
                <div className="space-y-2">
                  {accountMatches.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setSelectedAccountId(selectedAccountId === a.id ? null : a.id)}
                      className={`flex w-full items-center gap-3 rounded-lg border p-3 text-right transition-colors ${
                        selectedAccountId === a.id ? "border-primary bg-accent" : "border-border hover:bg-muted"
                      }`}
                    >
                      <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        selectedAccountId === a.id ? "border-primary bg-primary" : "border-muted-foreground"
                      }`}>
                        {selectedAccountId === a.id && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="flex-1">
                        <div className="text-[15px] font-semibold text-foreground">{a.account_name}</div>
                        {a.phone && <div className="text-[13px] text-muted-foreground" dir="ltr">{a.phone}</div>}
                      </div>
                    </button>
                  ))}
                  <button
                    onClick={() => setSelectedAccountId("new")}
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-right transition-colors ${
                      selectedAccountId === "new" ? "border-primary bg-accent" : "border-border hover:bg-muted"
                    }`}
                  >
                    <Plus className="h-5 w-5 shrink-0 text-primary" />
                    <span className="text-[15px] font-semibold text-foreground">יצירת לקוח חדש: {form.orgName}</span>
                  </button>
                </div>
              )}
            </Section>

            {/* התאמת איש קשר לפי טלפון */}
            <Section icon={Phone} title="זיהוי איש קשר לפי טלפון">
              {phoneMatch ? (
                <div className="space-y-2">
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-green-800">
                      <Check className="h-4 w-4" /> נמצא איש קשר קיים
                    </div>
                    <div className="mt-1.5 text-[15px] font-bold text-foreground">{phoneMatch.full_name}</div>
                    <div className="text-[13px] text-muted-foreground" dir="ltr">{phoneMatch.phone}</div>
                    {phoneMatchAccounts.length > 0 && (
                      <div className="mt-1 text-[13px] text-muted-foreground">
                        משויך ל: {phoneMatchAccounts.map((a) => a.account_name).join(", ")}
                      </div>
                    )}
                  </div>
                  {phoneMatchAccounts.length > 0 && !phoneMatchAccounts.some((a) => a.id === selectedAccountId) && selectedAccountId && selectedAccountId !== "new" && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[13px] text-amber-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>איש הקשר משויך ללקוח אחר. הוא ייושך גם ללקוח הנבחר כאיש קשר היסטורי.</span>
                    </div>
                  )}
                  <button
                    onClick={() => setSelectedContactId(selectedContactId === phoneMatch.id ? null : phoneMatch.id)}
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-right transition-colors ${
                      selectedContactId === phoneMatch.id ? "border-primary bg-accent" : "border-border hover:bg-muted"
                    }`}
                  >
                    <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      selectedContactId === phoneMatch.id ? "border-primary bg-primary" : "border-muted-foreground"
                    }`}>
                      {selectedContactId === phoneMatch.id && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <span className="text-[15px] font-semibold text-foreground">שיוך לאיש הקשר הקיים</span>
                  </button>
                  <button
                    onClick={() => setSelectedContactId("new")}
                    className={`flex w-full items-center gap-3 rounded-lg border p-3 text-right transition-colors ${
                      selectedContactId === "new" ? "border-primary bg-accent" : "border-border hover:bg-muted"
                    }`}
                  >
                    <Plus className="h-5 w-5 shrink-0 text-primary" />
                    <span className="text-[15px] font-semibold text-foreground">יצירת איש קשר חדש</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-[14px] text-muted-foreground">
                  לא נמצא איש קשר עם הטלפון הזה. ייווצר איש קשר חדש.
                </div>
              )}
            </Section>

            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="btn-ghost flex-1">
                חזרה
              </button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-[2]">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {saving ? "שומר…" : "שמירה ופתיחת כרטיס לקוח"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, required, children }) {
  return (
    <div className="space-y-1">
      <Label className="text-[13px] text-muted-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export default NewOpportunityDialog;