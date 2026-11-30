import { useEffect, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, Star, Phone, Mail, Banknote, Briefcase, User, Pencil } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { base44 } from "@/api/base44Client";
import { lecturerById as sampleLecturerById } from "@/lib/sample-data";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { LecturerNotes } from "@/components/admin/LecturerNotes";
import { LecturerProfileEdit } from "@/components/admin/LecturerProfileEdit";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, LECTURER_STAGES, toKey, toKeys, toLabel, toLabels } from "@/lib/lecturer-enums";

async function loadRecord(lecturerId, sampleName) {
  if (lecturerId.startsWith("db-")) {
    return base44.entities.Lecturer.get(lecturerId.slice(3));
  }
  if (sampleName) {
    const byName = await base44.entities.Lecturer.filter({ full_name: sampleName });
    const nameList = Array.isArray(byName) ? byName : byName?.items || [];
    return nameList[0] || null;
  }
  return null;
}

export function AdminLecturerProfile({ lecturerId }) {
  const sample = sampleLecturerById(lecturerId);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const found = await loadRecord(lecturerId, sample?.name);
      setRecord(found);
    } catch {
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }, [lecturerId, sample?.name]);

  useEffect(() => { reload(); }, [reload]);

  const handleSave = async (raw) => {
    const { duration_minutes, ...patch } = raw;
    if ("lecture_modes" in patch) patch.lecture_modes = toKeys(LECTURE_MODES, patch.lecture_modes);
    if ("regions" in patch) patch.regions = toKeys(REGIONS, patch.regions);
    if ("languages" in patch) patch.languages = toKeys(LANGUAGES, patch.languages);
    if ("invoice_type" in patch) patch.invoice_type = toKey(INVOICE_TYPES, patch.invoice_type) || undefined;
    let saved;
    if (record?.id) {
      saved = await base44.entities.Lecturer.update(record.id, patch);
    } else {
      saved = await base44.entities.Lecturer.create(patch);
    }
    setRecord(saved);
  };

  const displayName = record?.full_name || sample?.name || "מרצה";
  const stage = record?.lecturer_stage ? toLabel(LECTURER_STAGES, record.lecturer_stage) : sample?.stage || "מרצה";
  const rating = sample?.rating ?? null;
  const lecturesDone = sample?.lecturesDone ?? 0;
  const topics = sample?.topics || [];

  return (
    <PageShell
      title={displayName}
      subtitle="פרופיל מלא — נגיש לאדמין בלבד"
      width="narrow"
      actions={
        <div className="flex items-center gap-2">
          {record && !editing && (
            <button onClick={() => setEditing(true)} className="btn-secondary">
              <Pencil className="h-4 w-4" /> עריכה
            </button>
          )}
          <Link to="/lecturers" className="btn-ghost">
            <ArrowRight className="h-4 w-4" /> חזרה למאגר
          </Link>
        </div>
      }
    >
      {/* כותרת עם אווטר */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <LecturerAvatar name={displayName} size="lg" />
          <div className="min-w-0">
            <div className="text-lg font-bold text-foreground">{displayName}</div>
            <div className="text-sm text-muted-foreground">{stage}</div>
            {rating != null && (
              <div className="mt-1 flex items-center gap-1 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-medium text-foreground">{rating}</span>
                <span className="text-muted-foreground">· {lecturesDone} הרצאות</span>
              </div>
            )}
          </div>
        </div>
        {topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <span key={t} className="rounded-full bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-foreground">{t}</span>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-6 flex items-center justify-center rounded-2xl border border-border bg-card p-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="mr-2 text-sm">טוען פרטים…</span>
        </div>
      ) : editing ? (
        <LecturerProfileEdit
          record={record}
          sample={sample}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
        />
      ) : record ? (
        <div className="mt-6 space-y-4">
          <Section icon={User} title="פרטים אישיים">
            <Field label="טלפון" value={record.phone} />
            <Field label="אימייל" value={record.email} />
          </Section>

          <Section icon={Briefcase} title="פרטים מקצועיים">
            <Field label="ביו" value={record.bio} />
            <Field label="אופני הרצאה" value={toLabels(LECTURE_MODES, record.lecture_modes).join(" · ")} />
            <Field label="אזורים" value={toLabels(REGIONS, record.regions).join(" · ")} />
            <Field label="שפות" value={toLabels(LANGUAGES, record.languages).join(" · ")} />
          </Section>

          <Section icon={Banknote} title="פרטי תשלום וחשבונית">
            <Field label="בעל החשבון" value={record.account_holder} />
            <Field label="בנק" value={record.bank_name} />
            <Field label="סניף" value={[record.bank_branch, record.bank_branch_name].filter(Boolean).join(" — ")} />
            <Field label="מספר חשבון" value={record.bank_account_number} />
            <Field label="סוג חשבונית" value={toLabel(INVOICE_TYPES, record.invoice_type)} />
            <Field label="שם לחשבונית" value={record.invoice_name} />
            <Field label="עוסק/חברה" value={record.business_id} />
          </Section>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <p className="text-[15px] font-semibold text-foreground">עדיין אין רשומה במסד</p>
          <p className="mt-1 text-[14px] text-muted-foreground">
            לחץ על "עריכה" כדי ליצור רשומה עם הפרטים של המרצה ולשמור אותה.
          </p>
          <button onClick={() => setEditing(true)} className="btn-primary mx-auto mt-4">
            <Pencil className="h-4 w-4" /> צור וערוך פרופיל
          </button>
        </div>
      )}

      {!editing && (
        <LecturerNotes record={record} onSave={handleSave} />
      )}
    </PageShell>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-[16px] font-bold text-foreground">{title}</h2>
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function Field({ label, value }) {
  const empty = !value || (Array.isArray(value) && value.length === 0);
  return (
    <div className="flex gap-2 border-b border-border/60 pb-2.5 last:border-0 last:pb-0">
      <span className="w-32 shrink-0 text-[14px] text-muted-foreground">{label}</span>
      <span className={`text-[15px] ${empty ? "text-muted-foreground/50" : "font-medium text-foreground"}`}>
        {empty ? "—" : value}
      </span>
    </div>
  );
}

export default AdminLecturerProfile;