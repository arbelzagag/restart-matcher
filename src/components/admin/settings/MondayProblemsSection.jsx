// ── מה לא הסתנכרן, ולמה, עם "לנסות שוב". ומתחת: בדיקה יזומה של כל הבורדים מול Monday. ──
// הרשימה היא השגיאות שהסנכרון רשם (בלי קריאה ל-Monday). שדה שהסנכרון מחזיק בכוונה, ולא נרשם כשגיאה, מופיע רק בבדיקה.
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { CircleCheck, ExternalLink, Loader2, RefreshCw, SearchCheck, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BoardChecks, useBoardChecks } from "@/components/admin/settings/MondayBoardChecks";
import { recordLine } from "@/components/admin/MondaySyncBar";
import { retryMondayProblem } from "@/lib/monday-auto-fns";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { syncedText } from "@/lib/monday/sync-problem";
import { errorText } from "@/lib/monday/ui-errors";

const FAILED = new Set(["failed", "not_attempted", "paused"]);

function ProblemRow({ p, busy, disabled, onRetry }) {
  return (
    <li className="space-y-1.5 py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="rounded-full bg-muted px-2 py-0.5 text-[12px] font-semibold text-muted-foreground">{p.boardName}</span>
        <span className="text-[15px] font-semibold text-foreground">
          {p.inquiryNumber ? `#${p.inquiryNumber} ` : ""}
          <bdi>{p.deleted ? "רשומה שנמחקה ב-Base44" : p.name || "(בלי שם)"}</bdi>
        </span>
        {p.at && <span className="text-[12.5px] text-muted-foreground">{syncedText(p.at)}</span>}
      </div>
      <p className="text-[13.5px] leading-relaxed text-signal-urgent">{p.text}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <Button size="sm" variant="outline" onClick={() => onRetry(p)} disabled={disabled}>
          {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : p.deleted ? <X className="size-3.5" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
          {p.deleted ? "הסרה מהרשימה" : "לנסות שוב"}
        </Button>
        {p.path && <Link to={p.path} className="text-[13px] font-semibold text-primary hover:underline">פתיחה באפליקציה</Link>}
        {p.itemUrl && (
          <a href={p.itemUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
            פתיחה ב-Monday <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </div>
    </li>
  );
}

export default function MondayProblemsSection({ data, pause, onChanged }) {
  const [busy, setBusy] = useState(null); // המפתח של הבעיה שמנוסה עכשיו
  const checks = useBoardChecks();
  const { problems, unavailable, tick } = data;
  const isPaused = (board) => Boolean(pause.ok && (pause.all || pause.boards.find((b) => b.key === board)?.paused));
  const canRetry = problems.filter((p) => !isPaused(p.board));

  async function retryOne(p) {
    setBusy(p.key);
    const res = await retryMondayProblem({ data: { board: p.board, recordId: p.recordId, origin: window.location.origin } });
    return res.status === "record_deleted" ? { ok: true, line: "הבעיה הוסרה מהרשימה" } : { ok: !FAILED.has(res.status) && !res.unsent, line: recordLine(res) };
  }
  async function retry(list) {
    let ok = 0;
    let last = null;
    for (const p of list) {
      try {
        last = await retryOne(p);
        if (last.ok) ok += 1;
      } catch (error) {
        last = { ok: false, line: errorText(error, { write: true }) };
      }
    }
    setBusy(null);
    if (list.length === 1) (last.ok ? toast.success : toast.error)(last.ok ? "הסתנכרן" : "עדיין לא הסתנכרן", { description: last.line });
    else (ok === list.length ? toast.success : toast.error)(`${ok} מתוך ${list.length} הסתנכרנו`);
    onChanged();
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold text-foreground">מה לא הסתנכרן{problems.length ? ` (${problems.length})` : ""}</h2>
        {canRetry.length > 1 && (
          <Button size="sm" variant="outline" onClick={() => retry(canRetry)} disabled={Boolean(busy)}>
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
            לנסות שוב את כולן
          </Button>
        )}
      </div>
      {tick && tick.status !== "paused" && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[13.5px] text-amber-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>הריצה האוטומטית האחרונה ({syncedText(tick.at)}) לא הושלמה{tick.text ? `: ${tick.text}` : ""}. היא תנסה שוב לבד.</span>
        </p>
      )}
      {unavailable.length > 0 && <p className="mt-2 text-[13.5px] text-destructive">הבעיות לא נקראו ב: {unavailable.map((k) => MONDAY_BOARD_NAMES[k] || k).join(", ")}. כדאי לרענן.</p>}
      {problems.length > 0 ? (
        <ul className="divide-y divide-border">
          {problems.map((p) => <ProblemRow key={p.key} p={p} busy={busy === p.key} disabled={Boolean(busy) || isPaused(p.board)} onRetry={(x) => retry([x])} />)}
        </ul>
      ) : (
        !unavailable.length && (
          <p className="mt-2 flex items-center gap-2 text-[14px] text-muted-foreground">
            <CircleCheck className="size-4 text-signal-ok" aria-hidden />
            אין בעיות פתוחות.
          </p>
        )
      )}
      {pause.ok && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13.5px] text-muted-foreground">בדיקה של כל הבורדים מול Monday: מה עוד לא תואם, ואילו שדות לא יכולים לעבור. קריאה בלבד.</p>
            <Button size="sm" variant="outline" onClick={() => checks.start(pause.boards.map((b) => b.key))} disabled={checks.busy}>
              {checks.busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <SearchCheck className="size-3.5" aria-hidden />}
              {checks.busy ? "בודק…" : "בדיקה מול Monday"}
            </Button>
          </div>
          {(checks.busy || Object.keys(checks.results).length > 0) && <BoardChecks boards={pause.boards} checks={checks} />}
        </div>
      )}
    </section>
  );
}
