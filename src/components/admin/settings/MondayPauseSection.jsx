// ── מצב הסנכרון: פועל או מושבת, השבתה של הכול או של בורד אחד, והפעלה מחדש (MondayResumeDialog). ──
import { useState } from "react";
import { toast } from "sonner";
import { History, Loader2, Pause, Play, RefreshCw } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import MondayResumeDialog from "@/components/admin/settings/MondayResumeDialog";
import { setMondayPause } from "@/lib/monday-status-fns";
import { syncedText } from "@/lib/monday/sync-problem";
import { errorText } from "@/lib/monday/ui-errors";

const since = (p) => `${syncedText(p.at)}${p.name ? `, ${p.name}` : ""}`;
const DOT = { on: "bg-signal-ok", off: "bg-amber-500", wait: "bg-sky-500" };

function BoardRow({ board, allPaused, problems, onPause, onResume }) {
  const tone = allPaused || board.paused ? "off" : board.catchUp ? "wait" : "on";
  const text = allPaused
    ? board.paused ? "מושבת. יישאר מושבת גם אחרי ההפעלה הכללית" : "מושבת"
    : board.paused ? `מושבת מאז ${since(board.paused)}` : board.catchUp ? "פועל, ומשלים שינויים מזמן ההשבתה" : "פועל";
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[tone]}`} aria-hidden />
        <div className="min-w-0">
          <span className="text-[15px] font-medium text-foreground">{board.name}</span>
          <p className="text-[13px] text-muted-foreground">
            {text}
            {problems > 0 && <span className="text-signal-urgent"> · {problems === 1 ? "בעיה אחת" : `${problems} בעיות`}</span>}
          </p>
        </div>
      </div>
      {!allPaused && (
        <Button size="sm" variant="outline" onClick={() => (board.paused ? onResume(board) : onPause(board))} aria-label={`${board.paused ? "הפעלה" : "השבתה"} של ${board.name}`}>
          {board.paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
          {board.paused ? "הפעלה" : "השבתה"}
        </Button>
      )}
    </li>
  );
}

export default function MondayPauseSection({ pause, counts, tick, onChanged }) {
  const [ask, setAsk] = useState(null); // { scope, title }
  const [resume, setResume] = useState(null);
  const [saving, setSaving] = useState(false);
  const nameOf = new Map(pause.boards.map((b) => [b.key, b.name]));
  const boardsOf = (keys) => keys.map((key) => ({ key, name: nameOf.get(key) || key }));
  const waiting = pause.boards.filter((b) => b.catchUp).map((b) => b.key);

  async function pauseNow() {
    setSaving(true);
    try {
      const res = await setMondayPause({ data: { scope: ask.scope, on: true } });
      if (!res.ok) throw new Error(res.error);
      toast.success(ask.scope === "all" ? "הסנכרון מושבת" : `${ask.title}: הסנכרון מושבת`);
      setAsk(null);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSaving(false);
      onChanged();
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[18px] font-bold text-foreground">
            <span className={`size-2.5 rounded-full ${pause.all ? DOT.off : DOT.on}`} aria-hidden />
            {pause.all ? "הסנכרון מושבת" : "הסנכרון פועל"}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            {pause.all
              ? `מאז ${since(pause.all)}. שום דבר לא עובר בין Monday ל-Base44. מה שנשמר באפליקציה יעבור אחרי ההפעלה.`
              : tick?.startedAt ? `ריצה אוטומטית אחרונה: ${syncedText(tick.startedAt)}` : "עוד לא הייתה ריצה אוטומטית"}
          </p>
        </div>
        {pause.all ? (
          <Button onClick={() => setResume({ scope: "all", title: "כל הסנכרון", boards: boardsOf(pause.all.resumes) })}>
            <Play className="size-4" aria-hidden />
            הפעלה מחדש
          </Button>
        ) : (
          <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive" onClick={() => setAsk({ scope: "all", title: "כל הסנכרון" })}>
            <Pause className="size-4" aria-hidden />
            השבתת הסנכרון
          </Button>
        )}
      </div>

      {waiting.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sky-50 px-3 py-2 text-[13.5px] text-sky-950">
          <span>יש בורדים שעוד משלימים שינויים מזמן ההשבתה. זה קורה ברקע, תוך כמה דקות.</span>
          <Button size="sm" variant="outline" onClick={() => setResume({ finish: true, boards: boardsOf(waiting) })}>
            <RefreshCw className="size-3.5" aria-hidden />
            להשלים עכשיו
          </Button>
        </div>
      )}

      <ul className="mt-2 divide-y divide-border">
        {pause.boards.map((b) => (
          <BoardRow
            key={b.key}
            board={b}
            allPaused={Boolean(pause.all)}
            problems={counts?.[b.key] || 0}
            onPause={() => setAsk({ scope: b.key, title: b.name })}
            onResume={() => setResume({ scope: b.key, title: b.name, boards: boardsOf(b.resumes) })}
          />
        ))}
      </ul>

      {pause.log.length > 0 && (
        <details className="mt-1 text-[13.5px]">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 text-muted-foreground">
            <History className="size-3.5" aria-hidden />
            השבתות והפעלות אחרונות
          </summary>
          <ul className="mt-1.5 space-y-1">
            {pause.log.map((e) => (
              <li key={`${e.at}-${e.scope}`} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">{syncedText(e.at)}</span>
                <bdi className="font-medium">{e.name || "לא ידוע"}</bdi>
                <span>{e.scopeName}: {e.on ? "השבתה" : "הפעלה"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <AlertDialog open={Boolean(ask)} onOpenChange={(open) => !open && !saving && setAsk(null)}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogTitle>{ask?.scope === "all" ? "להשבית את כל הסנכרון?" : `להשבית את הסנכרון של ${ask?.title}?`}</AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">
            {ask?.scope === "all" ? "שום דבר לא יעבור בין Monday ל-Base44, לאף כיוון." : "הבורד הזה לא יסונכרן, לאף כיוון. שאר הבורדים ימשיכו כרגיל."} העבודה באפליקציה ממשיכה, ומה שנשמר בה יעבור אחרי ההפעלה מחדש. לפני ההפעלה יוצג מה עומד להשתנות.
          </AlertDialogDescription>
          <div className="flex flex-wrap gap-2">
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                pauseNow();
              }}
              disabled={saving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              השבתה
            </AlertDialogAction>
            <AlertDialogCancel disabled={saving} className="mt-0">ביטול</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
      {resume && <MondayResumeDialog target={resume} onClose={() => { setResume(null); onChanged(); }} onChanged={onChanged} />}
    </section>
  );
}
