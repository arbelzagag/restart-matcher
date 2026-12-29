import { useEffect, useState, useCallback } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight, Loader2, Banknote, Briefcase, User, Pencil } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useServerFn } from "@tanstack/react-start";
import { lecturerById } from "@/lib/live-data";
import { LecturerNotes } from "@/components/admin/LecturerNotes";
import { AdminLecturerHistory } from "@/components/admin/AdminLecturerHistory";
import { LecturerProfileEdit } from "@/components/admin/LecturerProfileEdit";
import { BankRequestStatusBadge } from "@/components/admin/BankUpdateRequestSection";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, LECTURER_STAGES, toLabel, toLabels } from "@/lib/lecturer-enums";
import { adminSaveRecord, adminLoadBankRequests } from "@/lib/data-fns";
import { unwrap } from "@/lib/schema/client";
import { useSignedPhoto } from "@/lib/lecturer-photo";
import LecturerValuesEditor from "@/components/admin/LecturerValuesEditor";
import LecturerChangesNotice from "@/components/admin/LecturerChangesNotice";
import LecturerIdentityCard from "@/components/admin/LecturerIdentityCard";
import { useCustomFields } from "@/components/admin/custom-fields/useCustomFields";
import { displayValue } from "@/lib/custom-fields";
import { formatIlPhone } from "@/lib/phone-format";
import RecordMenu from "@/components/admin/RecordMenu";
import MondaySyncTag from "@/components/admin/MondaySyncTag";

const loadRecord = (lecturerId) => base44.entities.Lecturer.get(lecturerId);

// from — העמוד שממנו נכנסו (לוח, פנייה, לקוח): כפתור החזרה מחזיר לשם, במקום ״חזרה למאגר״.
const BACK_LABELS = [["/inquiries", "חזרה לפנייה"], ["/accounts", "חזרה ללקוח"], ["/dashboard", "חזרה ללוח"], ["/opportunities", "חזרה לפנייה"]];
const backLabel = (from) => (BACK_LABELS.find(([p]) => from.startsWith(p)) || [null, from === "/" ? "חזרה ללוח" : "חזרה"])[1];

export function AdminLecturerProfile({ lecturerId, from }) {
  const router = useRouter();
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

  const custom = useCustomFields(record?.id);
  const customRows = (section) => custom.fields
    .filter((f) => f.section === section && !f.hidden)
    .map((f) => <Field key={f.id} label={f.recordId ? <>{f.label}<span className="block text-[12px]">רק אצל המרצה הזה</span></> : f.label} value={displayValue(f, custom.values[f.id])} />);

  const pendingBankRequest = bankRequests.find((r) => r.request_status === "pending");

  // כל שמירה עוברת בשרת דרך שכבת האכיפה; שגיאות חוזרות לפי שדה.
  const handleSave = async (patch) => {
    const saved = unwrap(await adminSaveRecord({ data: { entity: "Lecturer", id: record?.id, data: patch } }));
    setRecord(saved);
  };

  const displayName = record?.full_name || sample?.name || "מרצה";
  const stage = record?.lecturer_stage ? toLabel(LECTURER_STAGES, record.lecturer_stage) : sample?.stage || "מרצה";
  const lecturesDone = sample?.lecturesDone ?? 0;
  const [topics, setTopics] = useState(sample?.topics || []);
  useEffect(() => { setTopics(sample?.topics || []); }, [sample]);
  const photoUrl = useSignedPhoto(record?.profile_media_url || sample?.profile_media_url || "");

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-8 md:px-8 md:py-10">
      {/* פס עליון — כותרת ופעולות */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight text-foreground">{displayName}</h1>
          {/* בעיה בסנכרון עם Monday — רק כשיש (החלטה 28.12), במקום פס הסנכרון שהיה מעל הכרטיס. */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <p className="text-sm text-muted-foreground">פרופיל מלא — נגיש לאדמין בלבד</p>
            {record?.id && <MondaySyncTag entity="Lecturer" id={record.id} />}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {/* פתיחה ב-Monday — רק למרצה שקיים במערכת. */}
          {record?.id && <RecordMenu entity="Lecturer" id={record.id} />}
          {record && !editing && (
            <button onClick={() => setEditing(true)} className="btn-secondary">
              <Pencil className="h-4 w-4" /> עריכה
            </button>
          )}
          {from ? (
            // חזרה לעמוד שממנו הגיעו: אחורה בהיסטוריה (אותו מקום בעמוד); בלי היסטוריה — מעבר לעמוד עצמו.
            <Link
              to={from}
              onClick={(e) => {
                if (!router.history.canGoBack()) return;
                e.preventDefault();
                router.history.back();
              }}
              className="btn-ghost"
            >
              <ArrowRight className="h-4 w-4" /> {backLabel(from)}
            </Link>
          ) : (
            <Link to="/lecturers" className="btn-ghost">
              <ArrowRight className="h-4 w-4" /> חזרה למאגר
            </Link>
          )}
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
          custom={custom}
        />
      ) : record ? (
        <div className="space-y-6">
          {/* עדכונים שהמרצה עשה בעצמו בפרופיל — לידיעה בלבד, בלי אישור. הכניסה לעמוד מורידה את ההתראה. */}
          <LecturerChangesNotice
            lecturerId={record.id}
            onValuesChanged={(names) => {
              setTopics(names);
              if (sample) sample.topics = names;
            }}
          />

          {/* כרטיס זהות רחב */}
          <LecturerIdentityCard
            name={displayName}
            stage={stage}
            lecturesDone={lecturesDone}
            phone={record.phone}
            email={record.email}
            photoUrl={photoUrl}
          >
            <LecturerValuesEditor
              lecturerId={record.id}
              topics={topics}
              onSaved={(names) => {
                setTopics(names);
                if (sample) sample.topics = names;
              }}
            />
          </LecturerIdentityCard>

          {/* פרטים אישיים ומקצועיים — שני אזורים מקבילים */}
          <div className="grid gap-6 md:grid-cols-2">
            <InfoCard icon={User} title="פרטים אישיים" delay="d1">
              <Field label="טלפון" value={formatIlPhone(record.phone)} />
              <Field label="אימייל" value={record.email} />
              {customRows("personal")}
            </InfoCard>
            <InfoCard icon={Briefcase} title="פרטים מקצועיים" delay="d1">
              <Field label="ביו" value={record.bio} />
              <Field label="אופני הרצאה" value={toLabels(LECTURE_MODES, record.lecture_modes).join(" · ")} />
              <Field label="אזורים" value={toLabels(REGIONS, record.regions).join(" · ")} />
              <Field label="שפות" value={toLabels(LANGUAGES, record.languages).join(" · ")} />
              {customRows("professional")}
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
            לחץ על "עריכה" כדי ליצור רשומה עם הפרטים של המרצה ולשמור אותה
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