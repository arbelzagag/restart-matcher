// ── שלב הקישור הראשוני: תצוגה מקדימה, בחירה וכתיבה. למנהל בלבד. ──
// נכתבת רק עמודת base44 בפריט ב-Monday (בורדי test_sync שנפתחו לכתיבה). ב-Base44 לא נכתב כלום.
// ודאיים מסומנים מראש. הצעות לא מסומנות: בודקים ומסמנים ידנית.
import { useState } from "react";
import { CircleCheck, CircleSlash, Download, ExternalLink, Link2, ListChecks, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MONDAY_LINK } from "@/lib/monday/link/config";
import { applyMondayLinks, previewMondayLinks } from "@/lib/monday-link-fns";
import { errorText, lostResponse } from "@/lib/monday/ui-errors";
import { MATCH_LABELS } from "@/lib/monday/shadow/report";
import { SHADOW_BOARDS, mondayItemUrl } from "@/lib/monday/shadow/boards";

const boardName = (key) => SHADOW_BOARDS.find((b) => b.key === key)?.name || key;
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

const REASONS = {
  cell_filled: "בעמודת base44 כבר יש ערך אחר",
  duplicate: "נבחר פעמיים",
  not_a_pair: "כבר לא זוג בדוח",
  pair_changed: "הפריט מתאים עכשיו לרשומה אחרת",
  linked: "כבר מקושר",
  blocked: "בעמודת base44 כבר יש ערך אחר",
};
const RESULT = {
  written: { icon: CircleCheck, tone: "text-emerald-700", text: "נכתב" },
  failed: { icon: CircleSlash, tone: "text-destructive", text: "נכשל" },
  not_attempted: { icon: CircleSlash, tone: "text-muted-foreground", text: "לא נוסה (הכתיבה נעצרה)" },
};

function downloadJson(value, fileName) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

function PairRow({ row, boardId, route, selectable, checked, onToggle }) {
  return (
    <li className="flex items-start gap-3 rounded-lg border p-3 text-sm">
      {selectable && <Checkbox checked={checked} onCheckedChange={onToggle} aria-label={`לקשר את ${row.itemName}`} className="mt-0.5" />}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`rounded-full px-2 py-0.5 text-xs ${row.certain ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
            {row.certain ? "ודאי" : "לאישור"}
          </span>
          <span className="text-xs text-muted-foreground">{MATCH_LABELS[row.match] || row.match}</span>
          {row.reason && <span className="text-xs text-amber-800">{REASONS[row.reason] || row.reason}</span>}
        </div>
        <div className="grid gap-1 sm:grid-cols-2">
          <a href={mondayItemUrl(boardId, row.itemId)} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
            <span className="shrink-0 text-xs text-muted-foreground">Monday:</span>
            <bdi className="truncate">{row.itemName}</bdi>
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
          <a href={`/${route}/${row.recordId}`} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
            <span className="shrink-0 text-xs text-muted-foreground">Base44:</span>
            <bdi className="truncate">{row.recordName || "(בלי שם)"}</bdi>
            {row.recordDetail && <bdi className="truncate text-xs text-muted-foreground">{row.recordDetail}</bdi>}
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
        </div>
      </div>
    </li>
  );
}

// שורת האימות: קריאה חוזרת של הבורד אחרי הכתיבה.
function VerifyLine({ verify }) {
  if (!verify) return null;
  if (verify.error) return <p className="text-xs text-amber-800">האימות אחרי הכתיבה לא הצליח ({verify.error}). לחצו "רענון" ובדקו.</p>;
  const ok = verify.linked === verify.checked && !verify.truncated;
  const s = verify.summary;
  return (
    <div className={`space-y-1 text-xs ${ok ? "text-emerald-700" : "text-amber-800"}`}>
      <p className="flex items-center gap-1">
        {ok ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleSlash className="size-3.5" aria-hidden />}
        אימות: {verify.linked} מתוך {verify.checked} נמצאו מקושרים בקריאה חוזרת מ-Monday.
        {verify.truncated && " הקריאה נעצרה במגבלה."}
      </p>
      {verify.missing.length > 0 && (
        <p>
          לא נמצאו: {verify.missing.map((m) => m.itemName || m.itemId).join(", ")}
        </p>
      )}
      {s && (
        <p className="text-muted-foreground">
          בבורד עכשיו: {s.linked} מקושרים, {s.readyCertain} ודאיים ו-{s.readySuggested} הצעות שמחכים, {s.blocked} חסומים, {s.conflicts} התנגשויות.
        </p>
      )}
    </div>
  );
}

export function MondayLinkCard() {
  const [boardKey, setBoardKey] = useState(MONDAY_LINK.boards.find((b) => b.enabled)?.key || null);
  const [plan, setPlan] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [applied, setApplied] = useState(null);

  const load = async (key = boardKey) => {
    setBusy(true);
    setError(null);
    try {
      const res = await previewMondayLinks({ data: { board: key } });
      setPlan(res);
      setSelected(new Set(res.rows.filter((r) => r.status === "ready" && r.certain).map((r) => r.itemId)));
      return res;
    } catch (e) {
      setError(errorText(e, { fallback: "הקריאה נכשלה" }));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const choose = (key) => {
    setBoardKey(key);
    setPlan(null);
    setApplied(null);
    setSelected(new Set());
  };

  const ready = plan ? plan.rows.filter((r) => r.status === "ready") : [];
  const blocked = plan ? plan.rows.filter((r) => r.status === "blocked") : [];
  const linked = plan ? plan.rows.filter((r) => r.status === "linked") : [];
  const chosen = ready.filter((r) => selected.has(r.itemId));
  const toggle = (id, on) => setSelected((prev) => {
    const next = new Set(prev);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  });
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const base = MONDAY_LINK.baseUrl || origin;

  const write = async () => {
    setConfirmOpen(false);
    setWriting(true);
    setError(null);
    try {
      const res = await applyMondayLinks({ data: { board: plan.board.key, origin, pairs: chosen.map((r) => ({ itemId: r.itemId, recordId: r.recordId })) } });
      setApplied(res);
      await load(plan.board.key);
    } catch (e) {
      // תשובה שלא הגיעה: התוכנית הישנה כבר לא נכונה, ולכן מסתירים אותה עד תצוגה מקדימה חדשה.
      if (lostResponse(e)) {
        setPlan(null);
        setSelected(new Set());
        setApplied(null);
      }
      setError(errorText(e, { write: true, fallback: "הכתיבה נכשלה" }));
    } finally {
      setWriting(false);
    }
  };

  const s = plan?.summary;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">קישור ראשוני ל-Monday</h2>
        <p className="text-sm text-muted-foreground">
          הזוגות שדוח הצל מצא. מה שמסומן נכתב בעמודת base44 בפריט ב-Monday, כקישור לרשומה ב-Base44. שום עמודה אחרת לא משתנה, וב-Base44 לא נכתב כלום. רק
          בבורדי test_sync, ורק כשהעמודה ריקה. ודאיים מסומנים מראש; הצעות בודקים ומסמנים ידנית.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {MONDAY_LINK.boards.map((b) => (
          <Button key={b.key} size="sm" variant={boardKey === b.key ? "default" : "outline"} aria-pressed={boardKey === b.key} disabled={!b.enabled || busy || writing} onClick={() => choose(b.key)}>
            {boardName(b.key)}
            {!b.enabled && <span className="text-xs opacity-70">(עוד לא פתוח)</span>}
          </Button>
        ))}
        <Button onClick={() => load()} disabled={!boardKey || busy || writing}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ListChecks className="size-4" aria-hidden />}
          {plan ? "רענון" : "תצוגה מקדימה"}
        </Button>
      </div>

      {error && <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

      {applied && (
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          {applied.rejected.length > 0 ? (
            <>
              <p className="font-medium text-amber-800">לא נכתב כלום: מאז התצוגה המקדימה השתנו {count(applied.rejected.length, "זוג אחד", "זוגות")}. בדקו את הרשימה המעודכנת.</p>
              <ul className="list-disc ps-5 text-xs">
                {applied.rejected.map((r) => (
                  <li key={r.itemId}>
                    <span dir="ltr">{r.itemId}</span>: {REASONS[r.reason] || r.reason}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="font-medium">
                נכתבו {applied.written} מתוך {applied.results.length} ({applied.board.name}).
              </p>
              <VerifyLine verify={applied.verify} />
              <ul className="space-y-1">
                {applied.results.filter((r) => r.status !== "written").map((r) => {
                  const st = RESULT[r.status];
                  const Icon = st.icon;
                  return (
                    <li key={r.itemId} className="flex items-start gap-2 text-xs">
                      <Icon className={`mt-0.5 size-3.5 shrink-0 ${st.tone}`} aria-hidden />
                      <bdi>{r.itemName}</bdi>: {st.text}
                      {r.error && <span className="text-muted-foreground">({r.error})</span>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => downloadJson(applied, `monday-links-${applied.at.slice(0, 19).replace(/[:T]/g, "-")}.json`)}>
            <Download className="size-4" aria-hidden />
            הורדת התוצאה (JSON)
          </Button>
        </div>
      )}

      {plan && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {plan.board.name}: מוכנים לקישור {s.ready} ({s.readyCertain} ודאיים, {s.readySuggested} לאישור) · מקושרים כבר {s.linked} · חסומים {s.blocked}. לא
            הותאמו: רק ב-Monday {s.mondayOnly}, רק ב-Base44 {s.base44Only}, התנגשויות {s.conflicts}.
          </p>
          {(plan.truncated?.monday || plan.truncated?.base44) && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">הקריאה נעצרה במגבלה, ולכן אי אפשר לכתוב עכשיו.</p>
          )}

          {ready.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set(ready.map((r) => r.itemId)))} disabled={writing}>
                  סימון הכל
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set(ready.filter((r) => r.certain).map((r) => r.itemId)))} disabled={writing}>
                  רק הוודאיים
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set())} disabled={writing}>
                  ניקוי
                </Button>
                <Button className="ms-auto" onClick={() => setConfirmOpen(true)} disabled={!chosen.length || writing || busy || plan.truncated?.monday || plan.truncated?.base44}>
                  {writing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
                  כתיבת {count(chosen.length, "קישור אחד", "קישורים")} ל-Monday
                </Button>
              </div>
              <ul className="space-y-2">
                {[...ready].sort((a, b) => Number(a.certain) - Number(b.certain)).map((r) => (
                  <PairRow key={r.itemId} row={r} boardId={plan.board.id} route={plan.route} selectable checked={selected.has(r.itemId)} onToggle={(on) => toggle(r.itemId, on === true)} />
                ))}
              </ul>
            </>
          )}

          {blocked.length > 0 && (
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer font-medium">חסומים ({blocked.length}): בעמודת base44 כבר יש ערך אחר, ולא דורסים אותו</summary>
              <ul className="mt-2 space-y-2">
                {blocked.map((r) => (
                  <PairRow key={r.itemId} row={r} boardId={plan.board.id} route={plan.route} />
                ))}
              </ul>
            </details>
          )}
          {linked.length > 0 && (
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer font-medium">מקושרים כבר ({linked.length})</summary>
              <ul className="mt-2 space-y-2">
                {linked.map((r) => (
                  <PairRow key={r.itemId} row={r} boardId={plan.board.id} route={plan.route} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לכתוב {count(chosen.length, "קישור אחד", "קישורים")} ל-Monday?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  בבורד {plan?.board.name}, בעמודת base44 בלבד. מתוכם {chosen.filter((r) => !r.certain).length} הצעות שאישרת. השרת בודק שוב רגע לפני, ואם משהו השתנה לא
                  נכתב כלום.
                </p>
                <p>
                  הקישור ייראה כך: <code dir="ltr" className="break-all text-xs">{`${base}/${plan?.route}/…`}</code>
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction onClick={write}>כתיבה</AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
