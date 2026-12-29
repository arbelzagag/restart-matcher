import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { base44 } from "@/api/base44Client";
import { getMyLecturerSummary } from "@/lib/view-fns";
import { useLecturerPhoto, saveLecturerPhoto } from "@/lib/lecturer-photo";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { StageBadge } from "@/components/lecturer/StageBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PersonalDetailsForm } from "@/components/lecturer/profile/PersonalDetailsForm";
import { ProfessionalDetailsForm } from "@/components/lecturer/profile/ProfessionalDetailsForm";
import { PaymentDetailsForm } from "@/components/lecturer/profile/PaymentDetailsForm";
import { SharedFields, useSharedFields } from "@/components/lecturer/profile/SharedFields";
import { MyValues } from "@/components/lecturer/profile/MyValues";

const TRIGGER =
  "rounded-lg py-2.5 text-sm font-medium text-muted-foreground transition data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm";

export function LecturerProfilePage() {
  // שלב, מספר הרצאות ונושאים — מחושבים בשרת.
  const [lecturer, setLecturer] = useState(null);
  useEffect(() => { getMyLecturerSummary().then(setLecturer); }, []);
  const shared = useSharedFields();
  const { profile, loading, saving, save, saveProfessional, savePayment } = useLecturerProfile();
  const photoUrl = useLecturerPhoto();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const submit = async (action, message) => {
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(error?.fieldErrors ? "יש שדות שצריך לתקן — הפרטים מסומנים בטופס" : "השמירה נכשלה — נסה שוב");
      throw error;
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
      await saveLecturerPhoto(file_uri);
      toast.success("התמונה עודכנה");
    } catch {
      toast.error("העלאת התמונה נכשלה — נסה שוב");
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async () => {
    setUploading(true);
    try {
      await saveLecturerPhoto("");
      toast.success("התמונה הוסרה");
    } catch {
      toast.error("הסרת התמונה נכשלה — נסה שוב");
    } finally {
      setUploading(false);
    }
  };

  return (
    <PageShell
      title="הפרופיל שלי"
      subtitle="הפרטים שמופיעים אצל צוות RESTART ומשמשים לשיבוץ ההרצאות שלך"
      width="narrow"
    >

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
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
            {photoUrl && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={uploading}
                aria-label="הסר תמונה"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-card text-destructive shadow-md ring-2 ring-card transition-transform active:scale-95 disabled:opacity-70"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="min-w-0">
            <div className="text-lg font-semibold text-foreground">{profile.name}</div>
            {lecturer && (
              <>
                <StageBadge stage={lecturer.stage} size="sm" />
                <div className="mt-1 flex items-center gap-1 text-sm">
                  <span className="text-muted-foreground">{lecturer.lecturesDone} הרצאות</span>
                </div>
              </>
            )}
          </div>
        </div>

        {lecturer && <MyValues values={lecturer.topics} />}

        <p className="mt-4 text-xs text-muted-foreground">
          {photoUrl ? "אפשר להחליף את התמונה בלחיצה על המצלמה, או להסיר אותה בלחיצה על הפח" : "אפשר להוסיף תמונה בלחיצה על המצלמה"}
        </p>
      </div>

      {loading ? (
        <div className="mt-6 flex items-center justify-center rounded-2xl border border-border bg-card p-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="mr-2 text-sm">טוען את הפרטים שלך…</span>
        </div>
      ) : (
        <Tabs defaultValue="personal" dir="rtl" className="mt-6">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            <TabsTrigger value="personal" className={TRIGGER}>
              פרטים אישיים
            </TabsTrigger>
            <TabsTrigger value="professional" className={TRIGGER}>
              פרטים מקצועיים
            </TabsTrigger>
            <TabsTrigger value="payment" className={TRIGGER}>
              פרטי תשלום
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="mt-5">
            <PersonalDetailsForm
              profile={profile}
              saving={saving}
              onSave={(patch) => submit(() => save(patch), "הפרטים עודכנו בכל המערכת")}
            />
            <SharedFields section="personal" shared={shared} />
          </TabsContent>

          <TabsContent value="professional" className="mt-5">
            <ProfessionalDetailsForm
              profile={profile}
              saving={saving}
              onSave={(patch) => submit(() => saveProfessional(patch), "הפרטים המקצועיים נשמרו")}
            />
            <SharedFields section="professional" shared={shared} />
          </TabsContent>

          <TabsContent value="payment" className="mt-5">
            <PaymentDetailsForm
              profile={profile}
              saving={saving}
              onSave={(patch) => submit(() => savePayment(patch), "פרטי התשלום נשמרו")}
            />
          </TabsContent>
        </Tabs>
      )}
    </PageShell>
  );
}

export default LecturerProfilePage;