// ── שלב הדחיפה מ-Base44 ל-Monday: תצוגה מקדימה, בחירה וכתיבה. למנהל בלבד. ──
// עדכון פריטים מקושרים (רק השדות ש-Base44 קובע בהם), ויצירת פריטים לרשומות שקיימות רק ב-Base44.
// בורדי test_sync שנפתחו לדחיפה בלבד. ב-Base44 לא נכתב כלום. פרטי בנק לא מוצגים כאן — רק אם מולאו.
import { useState } from "react";
import { ArrowLeft, CircleCheck, CircleSlash, Download, ExternalLink, ListChecks, Loader2, Plus, Upload } from "lucide-react";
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
import { MONDAY_PUSH } from "@/lib/monday/push/config";
import { applyMondayPush, previewMondayPush } from "@/lib/monday-push-fns";
import { boardProblemText } from "@/lib/monday/push/board-check";
import { errorText, lostResponse } from "@/lib/monday/ui-errors";
import { SHADOW_BOARDS, mondayItemUrl } from "@/lib/monday/shadow/boards";

const boardName = (key) => SHADOW_BOARDS.find((b) => b.key === key)?.name || key;
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

const REASONS = {
  duplicate: "נבחר פעמיים",
  not_in_plan: "כבר לא בתוכנית",
  changed: "הערכים השתנו מאז התצוגה המקדימה",
  not_linked: "הפריט לא מקושר בעמודת base44",
  held: "מוחזק בגלל כפילות",
};
const SKIPS = {
  empty: "ריק",
  invalid_email: "מייל לא תקין",
  invalid_phone: "טלפון לא תקין",
  label_missing: "אין ב-Monday תווית בשם הזה",
  label_inactive: "התווית מושבתת ב-Monday",
  unsupported: "סוג עמודה שעוד לא נתמך",
  no_coordinates: "אין קואורדינטות",
  not_pushed: "לא נדחף בשלב הזה",
  invalid_number: "מספר לא תקין",
  invalid_date: "מועד לא תקין",
  relation_unread: "לא נקראו הפריטים בבורד המקושר",
  no_linked_item: "אין בבורד המקושר פריט עם קישור לרשומה הזו",
  ambiguous_linked_item: "יותר מפריט אחד בבורד המקושר מצביע על הרשומה הזו",
};
const RESULT = {
  written: { icon: CircleCheck, tone: "text-emerald-700", text: "נכתב" },
  nothing_to_write: { icon: CircleSlash, tone: "text-muted-foreground", text: "לא היה מה לכתוב" },
  failed: { icon: CircleSlash, tone: "text-destructive", text: "נכשל" },
  not_attempted: { icon: CircleSlash, tone: "text-muted-foreground", text: "לא נוסה (הכתיבה נעצרה)" },
};

function downloadJson(value, fileName) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

const BANK = "bank_details";
const shown = (f, v) => {
  if (f.field === BANK && v) return "מולא (התוכן לא מוצג)";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "ריק";
  return v || "ריק";
};
const MAX = MONDAY_PUSH.maxPerRun;

function PushRow({ row, boardId, route, selectable, checked, onToggle }) {
  return (
    <li className="flex items-start gap-3 rounded-lg border p-3 text-sm">
      {selectable && <Checkbox checked={checked} onCheckedChange={onToggle} aria-label={`לדחוף את ${row.name}`} className="mt-0.5" />}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${row.kind === "create" ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"}`}>
            {row.kind === "create" ? <Plus className="size-3" aria-hidden /> : <Upload className="size-3" aria-hidden />}
            {row.kind === "create" ? "פריט חדש" : "עדכון"}
          </span>
          {row.itemId && (
            <a href={mondayItemUrl(boardId, row.itemId)} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
              <span className="shrink-0 text-xs text-muted-foreground">Monday:</span>
              <bdi className="truncate">{row.name}</bdi>
              <ExternalLink className="size-3 shrink-0" aria-hidden />
            </a>
          )}
          <a href={`/${route}/${row.recordId}`} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
            <span className="shrink-0 text-xs text-muted-foreground">Base44:</span>
            {!row.itemId && <bdi className="truncate">{row.name}</bdi>}
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
        </div>
        <ul className="space-y-0.5 text-xs">
          {row.fields.map((f) => (
            <li key={f.field} className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground">{f.label}:</span>
              {row.kind === "update" && (
                <>
                  <bdi className="text-muted-foreground">{shown(f, f.from)}</bdi>
                  <ArrowLeft className="size-3 text-muted-foreground" aria-label="יוחלף ב" />
                </>
              )}
              <bdi className="font-medium">{shown(f, f.to)}</bdi>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

// שורת האימות: קריאה חוזרת של הבורד אחרי הכתיבה.
function VerifyLine({ verify }) {
  if (!verify) return null;
  if (verify.error) return <p className="text-xs text-amber-800">האימות אחרי הכתיבה לא הצליח ({verify.error}). לחצו "רענון" ובדקו.</p>;
  if (verify.skipped) return <p className="text-xs text-amber-800">בהרצה הזו לא נעשה אימות, כדי שהתשובה תגיע בזמן. הרשימה המעודכנת למטה היא האימות: מה שנכתב כבר לא מופיע בה.</p>;
  const ok = verify.ok === verify.checked && !verify.truncated;
  const s = verify.summary;
  return (
    <div className={`space-y-1 text-xs ${ok ? "text-emerald-700" : "text-amber-800"}`}>
      <p className="flex items-center gap-1">
        {ok ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleSlash className="size-3.5" aria-hidden />}
        אימות: {verify.ok} מתוך {verify.checked} נמצאו מעודכנים בקריאה חוזרת מ-Monday.
        {verify.truncated && " הקריאה נעצרה במגבלה."}
      </p>
      {verify.missing.length > 0 && <p>לא נמצאו מעודכנים: {verify.missing.map((m) => m.name).join(", ")}</p>}
      {s && (
        <p className="text-muted-foreground">
          בבורד עכשיו: {s.updates} פריטים לעדכון ({s.updateFields} שדות), {s.creates} ליצירה.
        </p>
      )}
    </div>
  );
}

export function MondayPushCard() {
  const [boardKey, setBoardKey] = useState(MONDAY_PUSH.boards.find((b) => b.enabled)?.key || null);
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
      const res = await previewMondayPush({ data: { board: key } });
      setPlan(res);
      // מסומנות מראש עד MAX שורות (המגבלה של דחיפה אחת).
      setSelected(new Set(res.rows.filter((r) => r.status === "ready").slice(0, MAX).map((r) => r.key)));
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
  const waiting = plan ? plan.rows.filter((r) => r.status !== "ready") : [];
  const chosen = ready.filter((r) => selected.has(r.key));
  const toggle = (key, on) => setSelected((prev) => {
    const next = new Set(prev);
    if (on) next.add(key);
    else next.delete(key);
    return next;
  });
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const base = MONDAY_LINK.baseUrl || origin;

  const write = async () => {
    setConfirmOpen(false);
    setWriting(true);
    setError(null);
    try {
      const res = await applyMondayPush({ data: { board: plan.board.key, origin, picks: chosen.map((r) => ({ key: r.key, sig: r.sig })) } });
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
  const problems = plan?.boardCheck || [];
  const updates = chosen.filter((r) => r.kind === "update").length;
  const creates = chosen.filter((r) => r.kind === "create").length;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">דחיפה מ-Base44 ל-Monday</h2>
        <p className="text-sm text-muted-foreground">
          בפריטים שמקושרים בעמודת base44 נכתבים רק השדות ש-Base44 קובע בהם. רשומה שקיימת רק ב-Base44 נוצרת כפריט חדש, כבר עם עמודת base44. לא מוחקים ב-Monday, וב-Base44 לא
          נכתב כלום. רק בבורדי test_sync.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {MONDAY_PUSH.boards.map((b) => (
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
              <p className="font-medium text-amber-800">לא נכתב כלום: מאז התצוגה המקדימה השתנו {count(applied.rejected.length, "שורה אחת", "שורות")}. בדקו את הרשימה המעודכנת.</p>
              <ul className="list-disc ps-5 text-xs">
                {applied.rejected.map((r) => (
                  <li key={r.key}>
                    <span dir="ltr">{r.key}</span>: {REASONS[r.reason] || r.reason}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="font-medium">
                נכתבו {applied.written} מתוך {applied.results.length} ({applied.board.name}).
              </p>
              {applied.outOfTime > 0 && (
                <p className="text-xs text-amber-800">
                  הכתיבה נעצרה אחרי כ-{Math.round(applied.timeBudgetMs / 1000)} שניות, כדי שהתשובה תגיע בזמן. {count(applied.outOfTime, "שורה אחת לא נוסתה", "שורות לא נוסו")}: הן מופיעות ברשימה המעודכנת, ואפשר לדחוף אותן עכשיו.
                </p>
              )}
              <VerifyLine verify={applied.verify} />
              <ul className="space-y-1">
                {applied.results.map((r) => {
                  const st = RESULT[r.status];
                  const Icon = st.icon;
                  if (r.status === "written" && !r.skipped.length) return null;
                  if (r.reason === "time_budget") return null;
                  return (
                    <li key={r.key} className="flex flex-wrap items-start gap-1.5 text-xs">
                      <Icon className={`mt-0.5 size-3.5 shrink-0 ${st.tone}`} aria-hidden />
                      <bdi>{r.name}</bdi>: {st.text}
                      {r.error && <span className="text-muted-foreground">({r.error})</span>}
                      {r.skipped.length > 0 && <span className="text-amber-800">לא נכתב: {r.skipped.map((x) => `${x.label} (${SKIPS[x.reason] || x.reason})`).join(", ")}</span>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => downloadJson(applied, `monday-push-${applied.at.slice(0, 19).replace(/[:T]/g, "-")}.json`)}>
            <Download className="size-4" aria-hidden />
            הורדת התוצאה (JSON)
          </Button>
        </div>
      )}

      {plan && (
        <div className="space-y-3">
          <p className="text-sm">
            {plan.board.name}: {s.updates} פריטים לעדכון ({s.updateFields} שדות), {s.creates} ליצירה.
            {s.notLinked > 0 && ` ${s.notLinked} לא מקושרים ולכן לא מעודכנים.`}
            {s.held > 0 && ` ${s.held} מוחזקים בגלל כפילות.`}
            {s.clearMonday > 0 && ` ${s.clearMonday} שדות "יימחקו ב-Monday" לא נכללים בשלב הזה.`}
          </p>
          {s.notPushed?.length > 0 && (
            <ul className="space-y-0.5 text-xs text-amber-800">
              {s.notPushed.map((f) => (
                <li key={f.field}>
                  {f.label}: לא נדחף בשלב הזה ({count(f.count, "שדה אחד", "שדות")}).{f.note && ` ${f.note}`}
                </li>
              ))}
            </ul>
          )}
          {(plan.truncated?.monday || plan.truncated?.base44) && <p className="text-sm text-amber-800">הקריאה נעצרה במגבלה, ולכן אי אפשר לכתוב.</p>}
          {problems.length > 0 && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <p className="font-medium">מבנה הבורד לא מתאים, ולכן אי אפשר לכתוב:</p>
              <ul className="list-disc ps-5 text-xs">
                {problems.map((p, i) => (
                  <li key={i}>{boardProblemText(p)}</li>
                ))}
              </ul>
            </div>
          )}

          {ready.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set(ready.slice(0, MAX).map((r) => r.key)))} disabled={writing}>
                  {ready.length > MAX ? `סימון ${MAX} הראשונות` : "סימון הכל"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set())} disabled={writing}>
                  ניקוי
                </Button>
                {chosen.length > MAX && <span className="text-xs text-amber-800">עד {MAX} שורות בכל דחיפה</span>}
                <Button className="ms-auto" onClick={() => setConfirmOpen(true)} disabled={!chosen.length || chosen.length > MAX || writing || busy || problems.length > 0 || plan.truncated?.monday || plan.truncated?.base44}>
                  {writing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
                  דחיפת {count(chosen.length, "שורה אחת", "שורות")} ל-Monday
                </Button>
              </div>
              <ul className="space-y-2">
                {ready.map((r) => (
                  <PushRow key={r.key} row={r} boardId={plan.board.id} route={plan.route} selectable checked={selected.has(r.key)} onToggle={(on) => toggle(r.key, on === true)} />
                ))}
              </ul>
            </>
          )}

          {waiting.length > 0 && (
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer font-medium">לא נדחפים ({waiting.length}): לא מקושרים, או מוחזקים בגלל כפילות</summary>
              <ul className="mt-2 space-y-2">
                {waiting.map((r) => (
                  <PushRow key={r.key} row={r} boardId={plan.board.id} route={plan.route} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לדחוף {count(chosen.length, "שורה אחת", "שורות")} ל-Monday?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  בבורד {plan?.board.name}: {count(updates, "עדכון אחד", "עדכונים")} ו-{count(creates, "פריט חדש אחד", "פריטים חדשים")}. השרת בודק שוב רגע לפני, ואם משהו השתנה לא נכתב
                  כלום.
                </p>
                {creates > 0 && (
                  <p>
                    בפריט חדש, עמודת base44 תיראה כך: <code dir="ltr" className="break-all text-xs">{`${base}/${plan?.route}/…`}</code>
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction onClick={write}>דחיפה</AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
