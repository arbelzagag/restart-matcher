import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, BellOff, History, LayoutDashboard, Loader2, PhoneCall, RotateCcw, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useBoardActions } from "@/components/admin/board/useBoardActions";
import FieldInput from "@/components/admin/inquiry/FieldInput";
import { fieldByKey } from "@/lib/inquiry";
import { adminRestoreLecture, adminRestorePreview } from "@/lib/lectures-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { cn } from "@/lib/utils";

const NOTE_MAX = 1000;
const NOTE_FIELD = { key: "note", type: "textarea", placeholder: "למשל: הלקוח חזר אלינו ורוצה לקיים את ההרצאה" };
// סדר השדות במסך: מועד, אופן ומיקום, קהל, מחיר. שדה ברוחב מלא — wide.
const LAYOUT = [
  { key: "date" }, { key: "time" },
  { key: "format", wide: true }, { key: "location", wide: true },
  { key: "participants" }, { key: "fee" },
  { key: "audience", wide: true },
];

// החזרת פנייה סגורה — כפתור אחד + חלון ששואל למה היא חוזרת:
//   mistake — נסגרה בטעות: הכול חוזר כמו שהיה (adminReopenInquiry).
//   back — הלקוח חזר: מתחילים מבירור (השחזור, מה שמתואר כאן למטה). לא קיים בהרצאה ש״לא התקיימה״ (canRestore).
// בשימוש ב״לא יצאו לפועל״ (שורה) ובדף הפנייה (הודעת הסגירה). ב״הלקוח חזר״ הכל חוזר ל״בירור וסגירת פרטים״ בלי שיבוץ;
// המרצה נבחר (מחדש) בתהליך הרגיל. השלב מוזכר בשורה הראשונה ברשימת ״מה יקרה״ — ברור, בלי הדגשה מיוחדת.
// kind: ״lecture״ (הרצאה שבוטלה אחרי שיבוץ) / ״inquiry״ (פנייה) — משנה רק טקסטים. התשובה מהשרת (data.kind) גוברת.
// data.marksCall — השחזור יסמן ״השיחה התקיימה״ (שלא סומנה עד עכשיו); מוצג כשורה שקטה באותה רשימה.
// לפני השחזור המנהל עובר על המועד, המיקום, הקהל והמחיר (ממולאים מראש כפי שהיו בביטול) ויכול לעדכן אותם.
// הבדיקות והשמירה בשרת: lecture-restore.server.js. הפרטים נטענים מחדש בכל פתיחה — כדי שהחסימות יהיו עדכניות.
// variant: ״row״ — כפתור קומפקטי בשורת הרשימה; ״notice״ — כפתור בהודעת הביטול בדף הפנייה.
// navigateAfter — אחרי השחזור עוברים לדף הפנייה (מהרשימה). בדף הפנייה עצמו נשארים, והוא מתעדכן.
export default function RestoreLectureButton({ opportunityId, org = "", kind = "lecture", variant = "row", navigateAfter = false, canRestore = true }) {
  const [picked, setPicked] = useState("");
  const mode = canRestore ? picked : "mistake";
  const { reopen } = useBoardActions();
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState({ status: "idle" });
  const [form, setForm] = useState({});
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();

  useEffect(() => {
    if (!open || mode !== "back") return undefined;
    let alive = true;
    setPreview({ status: "loading" });
    adminRestorePreview({ data: { id: opportunityId } })
      .then((d) => {
        if (!alive) return;
        if (d?.ok === false) return setPreview({ status: "error", message: Object.values(d.errors || {})[0] });
        setForm(d.fields);
        setPreview({ status: "ready", data: d });
      })
      .catch(() => alive && setPreview({ status: "error" }));
    return () => { alive = false; };
  }, [open, mode, opportunityId, attempt]);

  const onOpenChange = (next) => {
    if (busy) return;
    setOpen(next);
    if (!next) { setPicked(""); setErrors({}); setNote(""); setPreview({ status: "idle" }); }
  };

  const data = mode === "back" && preview.status === "ready" ? preview.data : null;
  const inquiry = (data?.kind || kind) === "inquiry";
  const noun = inquiry ? "הפנייה" : "ההרצאה";
  const blocked = !!data?.blockers?.length;
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors(({ [key]: _, _form, ...rest }) => rest);
  };
  // מועד שעבר — מסומן כבר בדפדפן; השרת בודק שוב.
  const pastDate = !!data && !!form.date && form.date < data.today;

  const undoClose = async () => {
    setBusy(true);
    const res = await reopen({ id: opportunityId });
    setBusy(false);
    if (!res.ok) return setErrors({ _form: res.error || "ההחזרה נכשלה" });
    setPicked("");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["lectures"] });
    if (navigateAfter) navigate({ to: "/inquiries/$id", params: { id: opportunityId }, search: { from: "lectures" } });
  };

  const restore = async () => {
    if (!data || blocked || busy) return;
    if (pastDate) return setErrors({ date: "המועד כבר עבר. יש לבחור מועד עתידי, או להשאיר ריק אם עוד לא נקבע" });
    setBusy(true);
    try {
      const res = await adminRestoreLecture({ data: { id: opportunityId, fields: form, note: note.trim() } });
      if (res?.ok === false) {
        setErrors(res.errors || { _form: "ההחזרה נכשלה" });
        return;
      }
      toast.success(`${noun} חזרה לטיפול`, {
        description:
          res?.warning ||
          `היא בלוח הראשי בשלב ״בירור וסגירת פרטים״. בוחרים מרצה${inquiry ? "" : " מחדש"} ושולחים בקשות זמינות כרגיל`,
      });
      setOpen(false);
      setNote("");
      setPicked("");
      qc.invalidateQueries({ queryKey: ["lectures"] });
      await reload().catch(() => null);
      if (navigateAfter) navigate({ to: "/inquiries/$id", params: { id: opportunityId }, search: { from: "lectures" } });
    } catch (e) {
      setErrors({ _form: e?.message || "ההחזרה נכשלה" });
    } finally {
      setBusy(false);
    }
  };

  const keys = new Set(data?.keys || []);
  const fields = LAYOUT.filter((f) => keys.has(f.key) && !(f.key === "location" && form.format === "virtual"));

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        {variant === "row" ? (
          <button
            type="button"
            aria-label={inquiry ? `החזרת הפנייה${org ? ` של ${org}` : ""}` : `החזרת ההרצאה${org ? ` ב${org}` : ""}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[12.5px] font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            החזרה
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-card px-3 text-[13.5px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            החזרת {noun}
          </button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent
        dir="rtl"
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-5 overflow-y-auto rounded-2xl p-6 text-right sm:max-w-[560px] sm:p-8"
      >
        <AlertDialogHeader className="space-y-2 text-right sm:text-right">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </span>
            <AlertDialogTitle className="text-[21px] font-bold">להחזיר את {noun}?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-[14.5px] leading-relaxed">
            {data ? [data.org, data.topic].filter(Boolean).join(" · ") || `${noun} שבוטלה` : canRestore ? "למה היא חוזרת?" : "ההרצאה תחזור לשלב ״מתוכננת״, עם אותו מרצה ואותו מועד."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {canRestore && (
          <RadioGroup dir="rtl" value={mode} onValueChange={(v) => { setErrors({}); setPicked(v); }} aria-label="למה הפנייה חוזרת" className="gap-2">
            <Way value="mistake" on={mode === "mistake"} title="נסגרה בטעות">חוזרת בדיוק לאן שהייתה. בקשות ושיבוץ חוזרים לתוקף, והמרצים יתעדכנו באפליקציה</Way>
            <Way value="back" on={mode === "back"} title="הלקוח חזר">מתחילים מ״בירור וסגירת פרטים״ ובוחרים מרצה מחדש</Way>
          </RadioGroup>
        )}

        {mode === "back" && preview.status === "loading" && (
          <p role="status" className="flex items-center gap-2 text-[14px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" /> טוען את פרטי {noun}…
          </p>
        )}
        {mode === "back" && preview.status === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[14px] text-foreground">
            <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
            {preview.message || "לא הצלחנו לטעון את פרטי ההרצאה."}
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold text-primary hover:underline">נסו שוב</button>
          </div>
        )}

        {data && (
          <>
            <ul className="space-y-2 rounded-xl bg-secondary/60 px-4 py-3 text-[13.5px] leading-relaxed text-foreground">
              <What icon={LayoutDashboard}>{noun} תחזור ללוח הראשי, לשלב ״בירור וסגירת פרטים״</What>
              {data.marksCall && <What icon={PhoneCall}>השיחה עם הלקוח תסומן כהתקיימה</What>}
              <What icon={UserRound}>
                {inquiry
                  ? "בוחרים מרצה ושולחים בקשות זמינות כרגיל"
                  : `השיבוץ הקודם${data.lecturerName ? ` (${data.lecturerName})` : ""} לא חוזר. בוחרים מרצה מחדש ושולחים בקשות זמינות כרגיל`}
              </What>
              <What icon={BellOff}>עכשיו לא נשלחת שום הודעה, לא למרצים ולא ללקוח</What>
              <What icon={History}>
                {inquiry
                  ? `${data.lossReason ? `סיבת הביטול (${data.lossReason})` : "השחזור"} תירשם ביומן הפעילות של הפנייה`
                  : `${data.lossReason ? `סיבת הביטול (${data.lossReason})` : "סיבת הביטול"} והמרצה הקודם יירשמו ביומן הפעילות של הפנייה`}
              </What>
            </ul>

            {blocked ? (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[14px] leading-relaxed text-foreground">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                {data.blockers[0]}
              </div>
            ) : (
              <section aria-labelledby={`restore-details-${opportunityId}`} className="space-y-3">
                <div>
                  <h3 id={`restore-details-${opportunityId}`} className="text-[15px] font-bold text-foreground">פרטי ההרצאה</h3>
                  <p className="text-[12.5px] text-muted-foreground">כדאי לוודא מול הלקוח. פרט שנשמר כאן יסומן כמאושר</p>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
                  {fields.map(({ key, wide }) => {
                    const field = fieldByKey(key);
                    const error = errors[key] || (key === "date" && pastDate ? "המועד כבר עבר. יש לבחור מועד עתידי, או להשאיר ריק אם עוד לא נקבע" : "");
                    const Wrap = field.type === "choice" ? "div" : "label";
                    return (
                      <Wrap
                        key={key}
                        className={cn("block", wide && "sm:col-span-2")}
                        {...(field.type === "choice" ? { role: "group", "aria-label": field.label } : {})}
                      >
                        <span className="block text-[12px] font-semibold text-muted-foreground">{field.label}</span>
                        <FieldInput field={field} value={form[key] ?? ""} onChange={set(key)} invalid={!!error} min={key === "date" ? data.today : undefined} />
                        {error && <span className="mt-1 block text-[12.5px] font-semibold text-destructive">{error}</span>}
                      </Wrap>
                    );
                  })}
                  <label className="block sm:col-span-2">
                    <span className="block text-[12px] font-semibold text-muted-foreground">הערה ליומן הפעילות (לא חובה)</span>
                    <FieldInput field={NOTE_FIELD} value={note} onChange={(v) => setNote(v.slice(0, NOTE_MAX))} />
                  </label>
                </div>
              </section>
            )}

          </>
        )}
        {errors._form && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[14px] text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
            {errors._form}
          </div>
        )}

        <AlertDialogFooter className="gap-2 border-t border-border pt-5 sm:justify-start">
          <button
            type="button"
            onClick={mode === "mistake" ? undoClose : restore}
            disabled={busy || !mode || (mode === "back" && (!data || blocked))}
            className="btn-primary inline-flex h-10 items-center justify-center gap-1.5 px-4 text-[14px] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
            החזרת {noun}
          </button>
          <AlertDialogCancel disabled={busy}>חזרה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Way({ value, on, title, children }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors", on ? "border-primary bg-accent/50" : "border-border hover:bg-accent/40")}>
      <RadioGroupItem value={value} className="mt-1 shrink-0" />
      <span>
        <span className="block text-[15px] font-semibold text-foreground">{title}</span>
        <span className="block text-[13px] leading-relaxed text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}

function What({ icon: Icon, children }) {
  return (
    <li className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}
