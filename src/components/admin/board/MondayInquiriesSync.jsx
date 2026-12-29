import { useState, useEffect } from "react";
import { RefreshCw, ExternalLink, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { syncInquiriesWithMonday } from "@/lib/monday-fns";
import { SALES_BOARD_URL } from "@/lib/monday/boards";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { MondayStuckChip, MondayStuckDialog, stuckTitle } from "@/components/admin/board/MondayStuckNotice";
import { problemLine } from "@/lib/monday/stuck";
import { MondayMismatchChip, MondayMismatchDialog } from "@/components/admin/board/MondayLecturerMismatch";
import { mismatchTitle, mondaySide, systemSide } from "@/lib/monday/lecturer-mismatch";
import FeedbackDuplicatesButton from "@/components/admin/board/FeedbackDuplicatesDialog";
import { markMondaySynced, pollOnce, retryFeedbackOnce, POLL_MS } from "@/lib/monday-catch-up";

// שורות הסיכום — מה יקרה (תצוגה מקדימה) או מה קרה (אחרי הסנכרון).
function linesOf(r, done) {
  const lines = [];
  if (r.created) lines.push(`${r.created} פניות חדשות ${done ? "נוצרו" : "ייווצרו"} במערכת מפריטים במאנדי`);
  if (r.linked) lines.push(`${r.linked} פניות קיימות ${done ? "קושרו" : "יקושרו"} לפריט התואם במאנדי`);
  if (r.updated) lines.push(`${r.updated} פניות ${done ? "עודכנו" : "יתעדכנו"} לפי שינויים במאנדי`);
  if (r.skipped) lines.push(`${r.skipped} עסקאות שכבר נסגרו בניצחון במאנדי לא ${done ? "נפתחו" : "ייפתחו"} כפניות (אין להן שיבוץ במערכת)`);
  if (r.pushed) lines.push(`${r.pushed} פניות ${done ? "נוספו" : "יתווספו"} לבורד במאנדי`);
  return lines;
}

// כפתור «סנכרון עם מאנדי» בלוח הראשי: קודם תצוגה מקדימה של מה שישתנה, ורק אחרי אישור — הסנכרון עצמו.
// הסנכרון הראשון גם מחבר את העדכונים המיידיים ממאנדי, כך שמכאן והלאה שינוי בבורד מגיע למערכת לבד.
export default function MondayInquiriesSync() {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  // שורות ממאנדי שלא נכנסו למערכת (מהבדיקה האחרונה) — מוצגות כתווית בסרגל ורשימה מלאה.
  const [stuck, setStuck] = useState([]);
  const [stuckOpen, setStuckOpen] = useState(false);
  // פניות שבמאנדי נבחר להן מרצה אחר מזה שבמערכת (מהבדיקה האחרונה).
  const [mismatches, setMismatches] = useState([]);
  const [mismatchOpen, setMismatchOpen] = useState(false);
  const { reload } = useOpportunityStore();

  // בדיקה כל דקה מה השתנה במאנדי (רק אחרי שכבר הורץ כאן סנכרון ידני). הלוח מתעדכן לבד מהשינויים.
  // תקלה מוצגת פעם אחת בלבד, לא בכל דקה.
  useEffect(() => {
    let warned = false;
    const seen = new Set();
    const tick = () => pollOnce()
      .then((res) => {
        if (res === null) return;
        const { problems, mismatches: found } = res;
        if (found) {
          setMismatches(found);
          // הודעה פעם אחת לכל פנייה חדשה ברשימה, לא בכל דקה.
          const fresh = found.filter((m) => !seen.has(m.itemId));
          fresh.forEach((m) => seen.add(m.itemId));
          if (fresh.length) {
            toast.info(mismatchTitle(found.length), {
              description: `${fresh[0].name}: ${mondaySide(fresh[0])} · ${systemSide(fresh[0])}`,
              classNames: { description: "!text-foreground !opacity-100" },
              action: { label: "פירוט", onClick: () => setMismatchOpen(true) },
              duration: 15000,
            });
          }
        }
        setStuck(problems);
        if (problems.length && !warned) {
          warned = true;
          toast.warning(stuckTitle(problems.length), {
            description: problemLine(problems[0]),
            classNames: { description: "!text-foreground !opacity-100" },
            action: { label: "פירוט", onClick: () => setStuckOpen(true) },
            duration: 15000,
          });
        }
      })
      .catch(() => null)
      // משוב לקוח שלא הגיע לבורד המשובים — נשלח שוב לבד (כל 10 דקות).
      .then(() => retryFeedbackOnce().catch(() => null));
    tick();
    const t = setInterval(tick, POLL_MS);
    return () => clearInterval(t);
  }, []);

  const openPreview = async () => {
    setBusy(true);
    try {
      setPreview(await syncInquiriesWithMonday({ data: { preview: true } }));
    } catch (error) {
      toast.error("לא הצלחנו להתחבר למאנדי", { description: error?.message || "נסו שוב בעוד רגע" });
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    setBusy(true);
    try {
      const r = await syncInquiriesWithMonday({ data: { origin: window.location.origin } });
      markMondaySynced("inquiries");
      await reload();
      setPreview(null);
      setStuck(r.failed);
      setMismatches(r.lecturerMismatch || []);
      const summary = linesOf(r, true).join(" · ") || "הכול כבר מסונכרן";
      if (r.failed.length) {
        toast.warning("הסנכרון הושלם חלקית", {
          description: `${summary} — ${problemLine(r.failed[0])}`,
          classNames: { description: "!text-foreground !opacity-100" },
          action: { label: "פירוט", onClick: () => setStuckOpen(true) },
        });
      } else if (r.rejected.length) toast.warning("הסנכרון הושלם חלקית", { description: `${summary} — ${r.rejected[0].name}: ${r.rejected[0].message}`, classNames: { description: "!text-foreground !opacity-100" } });
      else toast.success("הפניות סונכרנו עם מאנדי", { description: summary });
      if (r.live && !r.live.connected) toast.warning("העדכונים המיידיים ממאנדי לא חוברו", { description: r.live.message });
    } catch (error) {
      toast.error("הסנכרון נכשל", { description: error?.message || "נסו שוב בעוד רגע" });
    } finally {
      setBusy(false);
    }
  };

  const lines = preview ? linesOf(preview, false) : [];
  return (
    <>
      <button type="button" onClick={openPreview} disabled={busy} className="btn-ghost h-9 shrink-0 rounded-lg px-2.5 text-[13px]">
        <RefreshCw className={`h-4 w-4 ${busy && !preview ? "animate-spin" : ""}`} />
        סנכרון עם מאנדי
      </button>
      <FeedbackDuplicatesButton />
      <MondayStuckChip count={stuck.length} onOpen={() => setStuckOpen(true)} />
      <MondayStuckDialog problems={stuck} open={stuckOpen} onOpenChange={setStuckOpen} />
      <MondayMismatchChip count={mismatches.length} onOpen={() => setMismatchOpen(true)} />
      <MondayMismatchDialog mismatches={mismatches} open={mismatchOpen} onOpenChange={setMismatchOpen} />
      <Dialog open={!!preview} onOpenChange={(open) => !open && !busy && setPreview(null)}>
        <DialogContent className="max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" />
              סנכרון עם «מכירת הרצאות»
            </DialogTitle>
            <DialogDescription>
              הפניות במערכת והפריטים בבורד במאנדי יתעדכנו אלה לפי אלה. אחרי הסנכרון, שינויים בבורד מגיעים למערכת לבד תוך דקה (כשהלוח פתוח).
            </DialogDescription>
          </DialogHeader>
          {lines.length ? (
            <ul className="space-y-1.5 text-[14px]">
              {lines.map((line) => <li key={line} className="rounded-lg bg-accent/50 px-3 py-2">{line}</li>)}
            </ul>
          ) : (
            <p className="rounded-lg bg-accent/50 px-3 py-2 text-[14px]">הכול כבר מסונכרן — אין מה לעדכן.</p>
          )}
          {preview?.rejected?.length > 0 && (
            <p className="flex items-start gap-2 text-[13px] text-muted-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {preview.rejected.length} שינויי שלב במאנדי לא יתקבלו (למשל {preview.rejected[0].name}: {preview.rejected[0].message}). הפריטים יחזרו לשלב שבמערכת.
            </p>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <a href={SALES_BOARD_URL} target="_blank" rel="noreferrer" className="btn-ghost h-9 rounded-lg px-2.5 text-[13px]">
              <ExternalLink className="h-4 w-4" /> פתיחת הבורד
            </a>
            <button type="button" onClick={run} disabled={busy} className="btn-primary h-9 rounded-lg px-4 text-[13.5px]">
              {busy ? "מסנכרן…" : "לסנכרן"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
