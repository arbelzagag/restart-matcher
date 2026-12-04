import { useEffect, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, Banknote, Briefcase, User, Pencil } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useServerFn } from "@tanstack/react-start";
import { lecturerById } from "@/lib/live-data";
import { DEFAULT_LECTURER_LOGO } from "@/components/lecturer/LecturerAvatar";
import { LecturerNotes } from "@/components/admin/LecturerNotes";
import { AdminLecturerHistory } from "@/components/admin/AdminLecturerHistory";
import { LecturerProfileEdit } from "@/components/admin/LecturerProfileEdit";
import { BankRequestStatusBadge } from "@/components/admin/BankUpdateRequestSection";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, LECTURER_STAGES, toLabel, toLabels } from "@/lib/lecturer-enums";
import { StageBadge } from "@/components/lecturer/StageBadge";
import { adminSaveRecord, adminLoadBankRequests } from "@/lib/data-fns";
import { unwrap } from "@/lib/schema/client";

const loadRecord = (lecturerId) => base44.entities.Lecturer.get(lecturerId);

export function AdminLecturerProfile({ lecturerId }) {
  // מספר הרצאות ונושאים — מחושבים בשרת (לא נשמרים ברשומה).
  const sample = lecturerById(lecturerId);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [bankRequests, setBankRequests] = useState([]);
  const loadBankRequests = useServerFn(adminLoadBankRequests);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const found = await loadRecord(lecturerId);
      setRecord(found);
    } catch {
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }, [lecturerId]);

  const reloadBankRequests = useCallback(async () => {
    if (!record?.id) return;
    try {
      const rows = await loadBankRequests({ data: { lecturer_id: record.id } });
      setBankRequests(rows || []);
    } catch {
      setBankRequests([]);
    }
  }, [record?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { reloadBankRequests(); }, [reloadBankRequests]);

  // סנכרון בזמן-אמת: עדכון הרשומה מהמרצה מרענן את התיק. בזמן עריכה הטופס מחזיק מצב משלו ואינו נדרס.
  useEffect(() => {
    const unsubscribe = base44.entities.Lecturer.subscribe((event) => {
      if (event.type !== "update") return;
      if (event.id !== lecturerId) return;
      setRecord(event.data);
    });
    return () => { if (typeof unsubscribe === "function") unsubscribe(); };
  }, [lecturerId]);

  const pendingBankRequest = bankRequests.find((r) => r.request_status === "pending");

  // כל שמירה עוברת בשרת דרך שכבת האכיפה; שגיאות חוזרות לפי שדה.
  const handleSave = async (patch) => {
    const saved = unwrap(await adminSaveRecord({ data: { entity: "Lecturer", id: record?.id, data: patch } }));
    setRecord(saved);
  };

  const displayName = record?.full_name || sample?.name || "מרצה";
  const stage = record?.lecturer_stage ? toLabel(LECTURER_STAGES, record.lecturer_stage) : sample?.stage || "מרצה";
  const lecturesDone = sample?.lecturesDone ?? 0;
  const topics = sample?.topics || [];
  const photoUrl = record?.profile_media_url || sample?.profile_media_url || "";

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-8 md:px-8 md:py-10">
      {/* פס עליון — כותרת ופעולות */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight text-foreground">{displayName}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">פרופיל מלא — נגיש לאדמין בלבד</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {record && !editing && (
            <button onClick={() => setEditing(true)} className="btn-secondary">
              <Pencil className="h-4 w-4" /> עריכה
            </button>
          )}
          <Link to="/lecturers" className="btn-ghost">
            <ArrowRight className="h-4 w-4" /> חזרה למאגר
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="lp-card flex items-center justify-center gap-3 rounded-2xl border border-border bg-card py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm">טוען פרטים…</span>
        </div>
      ) : editing ? (
        <LecturerProfileEdit
          record={record}
          sample={sample}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
          pendingRequest={pendingBankRequest}
          onBankRequestSent={reloadBankRequests}
        />
      ) : record ? (
        <div className="space-y-6">
          {/* כרטיס זהות רחב */}
          <div className="lp-id rounded-3xl border border-border bg-card p-8 shadow-lg md:p-10">
            <div className="flex flex-wrap items-center gap-6 md:gap-8">
              {photoUrl ? (
                <div
                  className="h-32 w-32 shrink-0 overflow-hidden rounded-full md:h-36 md:w-36"
                  style={{ boxShadow: "0 0 0 1.5px #00707A", border: "2px solid #fff" }}
                >
                  <img src={photoUrl} alt={displayName} className="h-full w-full object-cover" />
                </div>
              ) : (
                <div
                  className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full md:h-36 md:w-36"
                  style={{
                    background: "linear-gradient(135deg,#cfe6e8,#e9f3f4)",
                    boxShadow: "0 0 0 1.5px #00707A",
                    border: "2px solid #fff",
                  }}
                >
                  <img
                    src={DEFAULT_LECTURER_LOGO}
                    alt={displayName ? `לוגו RESTART — ${displayName}` : "לוגו RESTART"}
                    className="rounded-full object-cover"
                    style={{ width: "80%", height: "80%" }}
                  />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-3xl font-extrabold leading-tight text-foreground md:text-4xl">{displayName}</h2>
                <div className="mt-1.5"><StageBadge stage={stage} /></div>
                <div className="mt-2 flex items-center gap-2 text-base">
                  <span className="text-muted-foreground">{lecturesDone} הרצאות</span>
                </div>
              </div>
            </div>
            {topics.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">עוד לא הוגדרו נושאים פעילים</p>
            ) : (
              <div className="mt-6 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <span key={t} className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground">{t}</span>
                ))}
              </div>
            )}
            <div className="lp-id-bar" />
          </div>

          {/* פרטים אישיים ומקצועיים — שני אזורים מקבילים */}
          <div className="grid gap-6 md:grid-cols-2">
            <InfoCard icon={User} title="פרטים אישיים" delay="d1">
              <Field label="טלפון" value={record.phone} />
              <Field label="אימייל" value={record.email} />
            </InfoCard>
            <InfoCard icon={Briefcase} title="פרטים מקצועיים" delay="d1">
              <Field label="ביו" value={record.bio} />
              <Field label="אופני הרצאה" value={toLabels(LECTURE_MODES, record.lecture_modes).join(" · ")} />
              <Field label="אזורים" value={toLabels(REGIONS, record.regions).join(" · ")} />
              <Field label="שפות" value={toLabels(LANGUAGES, record.languages).join(" · ")} />
            </InfoCard>
          </div>

          {/* פרטי תשלום וחשבונית — כרטיס מלא */}
          <InfoCard icon={Banknote} title="פרטי תשלום וחשבונית" delay="d2">
            {pendingBankRequest && (
              <div className="mb-4">
                <BankRequestStatusBadge request={pendingBankRequest} />
              </div>
            )}
            <div className="grid gap-x-8 md:grid-cols-2">
              <Field label="בעל החשבון" value={record.account_holder} />
              <Field label="בנק" value={record.bank_name} />
              <Field label="סניף" value={[record.bank_branch, record.bank_branch_name].filter(Boolean).join(" — ")} />
              <Field label="מספר חשבון" value={record.bank_account_number} />
              <Field label="סוג חשבונית" value={toLabel(INVOICE_TYPES, record.invoice_type)} />
              <Field label="שם לחשבונית" value={record.invoice_name} />
              <Field label="עוסק/חברה" value={record.business_id} />
            </div>
          </InfoCard>

          {/* היסטוריית הרצאות */}
          <AdminLecturerHistory lecturerId={lecturerId} />

          {/* הערות פנימיות */}
          <LecturerNotes record={record} onSave={handleSave} />
        </div>
      ) : (
        <div className="lp-card rounded-3xl border-2 border-dashed border-border bg-card p-10 text-center">
          <p className="text-lg font-bold text-foreground">עדיין אין רשומה במסד</p>
          <p className="mt-2 text-sm text-muted-foreground">
            לחץ על "עריכה" כדי ליצור רשומה עם הפרטים של המרצה ולשמור אותה.
          </p>
          <button onClick={() => setEditing(true)} className="btn-primary mx-auto mt-5">
            <Pencil className="h-4 w-4" /> צור וערוך פרופיל
          </button>
        </div>
      )}
    </div>
  );
}

// כרטיס מידע עם כותרת ואייקון — בשפת העיצוב החדשה.
function InfoCard({ icon: Icon, title, children, delay }) {
  return (
    <div className={`lp-card ${delay ? `lp-card-${delay}` : ""} rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8`}>
      <div className="mb-5 flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-bold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// שורת שדה — תווית מול ערך, עם קו מפריד.
function Field({ label, value }) {
  const empty = !value || (Array.isArray(value) && value.length === 0);
  return (
    <div className="flex gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
      <span className="w-28 shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className={`text-base ${empty ? "text-muted-foreground/50" : "font-semibold text-foreground"}`}>
        {empty ? "—" : value}
      </span>
    </div>
  );
}

export default AdminLecturerProfile;