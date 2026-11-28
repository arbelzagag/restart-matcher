import { useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Phone, Mail, CalendarCheck, Star, Pencil } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { currentLecturer } from "@/lib/sample-data";
import { useLecturerPhoto, saveLecturerPhoto } from "@/lib/lecturer-photo";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { ProfileEditForm } from "@/components/lecturer/ProfileEditForm";

export function LecturerProfilePage() {
  const lecturer = currentLecturer;
  const { profile, loading, saving, save } = useLecturerProfile();
  const photoUrl = useLecturerPhoto();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const onSaveProfile = async (patch) => {
    try {
      await save(patch);
      setEditing(false);
      toast.success("הפרטים עודכנו ויופיעו בכל המערכת");
    } catch {
      toast.error("שמירת הפרטים נכשלה — נסה שוב");
    }
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("אפשר להעלות קובץ תמונה בלבד");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("התמונה גדולה מדי — עד 5MB");
      return;
    }
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      saveLecturerPhoto(file_uri);
      toast.success("התמונה עודכנה");
    } catch {
      toast.error("העלאת התמונה נכשלה — נסה שוב");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">הפרופיל שלי</h1>
          <p className="mt-2 text-sm text-muted-foreground">כך הפרטים שלך מופיעים אצל צוות RESTART</p>
        </div>
        {!editing && !loading && (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:bg-accent"
          >
            <Pencil className="h-4 w-4" /> עריכת פרטים
          </button>
        )}
      </header>

      {editing && (
        <div className="mb-6">
          <ProfileEditForm profile={profile} saving={saving} onSave={onSaveProfile} onCancel={() => setEditing(false)} />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card p-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="mr-2 text-sm">טוען את הפרטים שלך…</span>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-6">
              <div className="relative">
                <LecturerAvatar name={profile.name} photoUrl={photoUrl} size="lg" />
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                  aria-label={photoUrl ? "שנה תמונה" : "העלה תמונה"}
                  className="absolute -bottom-1 -left-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-card transition-transform active:scale-95 disabled:opacity-70"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                </button>
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
              </div>

              <div className="min-w-0">
                <div className="text-lg font-semibold text-foreground">{profile.name}</div>
                <div className="text-xs text-muted-foreground">{lecturer.stage}</div>
                <div className="mt-1 flex items-center gap-1 text-sm">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-medium text-foreground">{lecturer.rating}</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              {photoUrl ? "אפשר להחליף את התמונה בכל רגע בלחיצה על המצלמה." : "אפשר להוסיף תמונה בלחיצה על המצלמה."}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <InfoRow icon={Phone} label="טלפון" value={profile.phone} />
            <InfoRow icon={Mail} label="אימייל" value={profile.email} />
            <InfoRow icon={CalendarCheck} label="הרצאות שבוצעו" value={String(lecturer.lecturesDone)} />
            <InfoRow icon={Star} label="דירוג ממוצע" value={String(lecturer.rating)} />
          </div>
        </>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-medium text-foreground">{value || "—"}</div>
      </div>
    </div>
  );
}

export default LecturerProfilePage;