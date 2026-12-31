// ── הפעלה מחדש אחרי השבתה: מה עומד להשתנות ← אישור ← השלמה של כל בורד, צעד אחרי צעד. ──
// נסגר או נותק באמצע: הבורדים שנשארו מסומנים בשרת, והסנכרון ברקע משלים אותם תוך כמה דקות.
// finish: בלי בדיקה ובלי הפעלה — רק ההשלמה של בורדים שעוד מחכים לה.
import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BoardChecks, checkIsEmpty, useBoardChecks } from "@/components/admin/settings/MondayBoardChecks";
import { catchUpMondayBoard, setMondayPause } from "@/lib/monday-status-fns";
import { errorText } from "@/lib/monday/ui-errors";

// גבול לצעדים של בורד אחד מהדפדפן (עד 20 פריטים חדשים בכל צעד). מה שנשאר — ברקע.
const MAX_STEPS = 40;

// סיכום לבורד, מכל הצעדים שלו.
function resultText(r) {
  const parts = [];
  if (r.updated) parts.push(`עודכנו ${r.updated}`);
  if (r.created) parts.push(`נוצרו ${r.created}`);
  const left = (r.failed || 0) + (r.unsent || 0);
  if (left) parts.push(`${left === 1 ? "אחד לא עבר במלואו, ומופיע" : `${left} לא עברו במלואם, ומופיעים`} ברשימת הבעיות`);
  if (r.error) parts.push(r.error);
  if (!r.done && !r.running) parts.push("השאר יושלם ברקע תוך כמה דקות");
  if (r.running) return parts.length ? `${parts.join(" · ")} · ממשיך…` : "מסתנכרן…";
  return parts.length ? parts.join(" · ") : "אין מה לעדכן";
}

function StepRow({ name, r }) {
  const bad = r && !r.running && (r.failed || r.unsent || r.error || !r.done);
  return (
    <li className="flex items-start gap-2 py-2.5">
      <span className="mt-0.5 shrink-0">
        {r?.running ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden /> : bad ? <CircleAlert className="size-4 text-amber-700" aria-hidden /> : r ? <CircleCheck className="size-4 text-signal-ok" aria-hidden /> : <span className="block size-4" />}
      </span>
      <span className="min-w-0">
        <span className="text-[14.5px] font-semibold">{name}</span>
        <span className="block text-[13px] text-muted-foreground">{r ? resultText(r) : "ממתין"}</span>
      </span>
    </li>
  );
}

// target: { scope, title, boards: [{ key, name }], finish }.
export default function MondayResumeDialog({ target, onClose, onChanged }) {
  const checks = useBoardChecks();
  const [phase, setPhase] = useState(target.finish ? "run" : "check");
  const [steps, setSteps] = useState({});
  const [error, setError] = useState(null);
  const started = useRef(false);
  const keys = target.boards.map((b) => b.key);

  async function catchUp() {
    setPhase("run");
    for (const board of keys) {
      const sum = { updated: 0, created: 0, failed: 0, unsent: 0, error: null, done: false };
      setSteps((s) => ({ ...s, [board]: { ...sum, running: true } }));
      try {
        for (let i = 0; i < MAX_STEPS; i++) {
          const r = await catchUpMondayBoard({ data: { board, origin: window.location.origin } });
          sum.updated += r.updated || 0;
          sum.created += r.created || 0;
          sum.failed += r.failed || 0;
          sum.unsent = r.unsent || 0;
          // קישורים בבורדים הקודמים שהושלמו בזכות הפריטים שנוצרו בצעד הזה.
          const healed = Object.entries(r.healed || {});
          if (healed.length) setSteps((s) => ({ ...s, ...Object.fromEntries(healed.filter(([k]) => s[k]).map(([k, count]) => [k, { ...s[k], unsent: Math.max(0, (s[k].unsent || 0) - count) }])) }));
          sum.error = r.error || null;
          sum.done = r.done;
          if (r.stop) break;
          const now = { ...sum };
          setSteps((s) => ({ ...s, [board]: { ...now, running: true } }));
        }
      } catch (e) {
        sum.error = errorText(e);
      }
      setSteps((s) => ({ ...s, [board]: { ...sum, running: false } }));
    }
    setPhase("done");
    onChanged();
  }

  async function resume() {
    setError(null);
    setPhase("saving");
    try {
      const res = await setMondayPause({ data: { scope: target.scope, on: false } });
      if (!res.ok) throw new Error(res.error);
    } catch (e) {
      setError(errorText(e));
      setPhase("check");
      return;
    }
    onChanged();
    await catchUp();
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (target.finish) catchUp();
    else checks.start(keys);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const checking = phase === "check" || phase === "saving";
  const results = keys.map((k) => checks.results[k]);
  const allEmpty = !checks.busy && results.every((r) => r?.data && !r.data.truncated && checkIsEmpty(r.data));
  const unknown = !checks.busy && results.some((r) => r?.error || r?.data?.truncated);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir="rtl" className="flex max-h-[85vh] max-w-[620px] flex-col gap-3 overflow-hidden p-5 text-right">
        <DialogTitle className="pl-8 text-[18px]">{checking ? `הפעלה מחדש: ${target.title}` : phase === "done" ? "הסנכרון פועל" : "משלים את מה שהשתנה"}</DialogTitle>
        <DialogDescription className="text-[13.5px] leading-relaxed">
          {checking
            ? "זה מה שישתנה ברגע ההפעלה. עריכה ב-Monday בעמודה חסומה חוזרת לערך של Base44."
            : phase === "done"
              ? "כל שינוי חדש עובר מעכשיו כרגיל."
              : "אפשר לסגור את החלון. מה שלא יסתיים כאן יושלם ברקע תוך כמה דקות."}
        </DialogDescription>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {checking ? <BoardChecks boards={target.boards} checks={checks} /> : <ul className="divide-y divide-border">{target.boards.map((b) => <StepRow key={b.key} name={b.name} r={steps[b.key]} />)}</ul>}
        </div>
        {checking && allEmpty && <p className="text-[13.5px] text-muted-foreground">שום דבר לא השתנה בזמן ההשבתה.</p>}
        {checking && unknown && <p className="text-[13.5px] text-amber-800">יש בורדים שלא נבדקו עד הסוף. אפשר להפעיל, בלי לדעת מראש מה ישתנה בהם.</p>}
        {error && <p role="alert" className="text-[13.5px] text-destructive">{error}</p>}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {checking ? (
            <>
              <Button onClick={resume} disabled={checks.busy || phase === "saving"}>
                {checks.busy || phase === "saving" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Play className="size-4" aria-hidden />}
                {checks.busy ? "בודק מה השתנה…" : "הפעלה וסנכרון"}
              </Button>
              <Button variant="outline" onClick={onClose} disabled={phase === "saving"}>להשאיר מושבת</Button>
            </>
          ) : (
            <Button variant="outline" onClick={onClose}>סגירה</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
