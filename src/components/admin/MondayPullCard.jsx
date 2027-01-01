// ── שלב היישור מ-Monday ל-Base44: תצוגה מקדימה, בחירה וכתיבה. למנהל בלבד. ──
// השלמה: בפריטים מקושרים, שדות שריקים ב-Base44 ומלאים ב-Monday (רק השדות שנפתחו לשלב הזה, pull/config).
// יצירה: פריט שקיים רק ב-Monday ← רשומה חדשה ב-Base44, ועמודת base44 שלו נכתבת. ערך קיים ב-Base44 לא נדרס.
import { useState } from "react";
import { CircleCheck, CircleSlash, Download, ExternalLink, FilePlus, ListChecks, Loader2, PenLine } from "lucide-react";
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
import { MONDAY_PULL } from "@/lib/monday/pull/config";
import { applyMondayPull, previewMondayPull } from "@/lib/monday-pull-fns";
import { errorText, lostResponse } from "@/lib/monday/ui-errors";
import { SHADOW_BOARDS, mondayItemUrl } from "@/lib/monday/shadow/boards";

const boardName = (key) => SHADOW_BOARDS.find((b) => b.key === key)?.name || key;
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const MAX = MONDAY_PULL.maxPerRun;

const REASONS = {
  duplicate: "נבחר פעמיים",
  not_in_plan: "כבר לא בתוכנית",
  changed: "הערכים השתנו מאז התצוגה המקדימה",
  not_linked: "הפריט לא מקושר בעמודת base44",
  no_name: "אין שם לרשומה החדשה",
  create_closed: "בבורד הזה לא נוצרות רשומות",
  blocked: "אין מה לכתוב",
};
const STATUS_TEXT = { not_linked: "לא מקושר", no_name: "אין שם", create_closed: "יצירה לא פתוחה בבורד הזה", blocked: "אין מה לכתוב" };
const SKIPS = {
  empty: "ריק",
  label_unknown: "אין ב-Base44 ערך עם התווית הזו",
  not_pulled: "לא נמשך בשלב הזה",
  no_contact: "לפנייה אין איש קשר מקושר",
  contact_missing: "איש הקשר לא נמצא",
  has_contact: "לפנייה יש איש קשר מקושר, והשם בא ממנו",
  not_empty: "כבר מלא ב-Base44",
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

function PullRow({ row, boardId, route, selectable, checked, onToggle }) {
  const create = row.kind === "create";
  const why = new Map((row.skipped || []).map((x) => [x.field, x.reason]));
  return (
    <li className="flex items-start gap-3 rounded-lg border p-3 text-sm">
      {selectable && <Checkbox checked={checked} onCheckedChange={onToggle} aria-label={`ליישר את ${row.name}`} className="mt-0.5" />}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${create ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"}`}>
            {create ? <FilePlus className="size-3" aria-hidden /> : <PenLine className="size-3" aria-hidden />}
            {create ? "רשומה חדשה" : "השלמה"}
          </span>
          <a href={mondayItemUrl(boardId, row.itemId)} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
            <span className="shrink-0 text-xs text-muted-foreground">Monday:</span>
            <bdi className="truncate">{row.name}</bdi>
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
          {row.recordId && route && (
            <a href={`/${route}/${row.recordId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
              <span className="text-xs text-muted-foreground">Base44</span>
              <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
          {row.status !== "ready" && <span className="text-xs text-amber-800">{STATUS_TEXT[row.status] || row.status}</span>}
        </div>
        <ul className="space-y-0.5 text-xs">
          {row.fields.map((f) => (
            <li key={f.field} className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground">{f.label}:</span>
              <bdi className="font-medium">{f.to || "ריק"}</bdi>
              {why.has(f.field) && <span className="text-amber-800">(לא ייכתב: {SKIPS[why.get(f.field)] || why.get(f.field)})</span>}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

// שורת האימות: דוח צל חדש אחרי הכתיבה.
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
        אימות: {verify.ok} מתוך {verify.checked} נמצאו מיושרים בדוח צל חדש.
        {verify.truncated && " הקריאה נעצרה במגבלה."}
      </p>
      {verify.missing.length > 0 && <p>לא נמצאו מיושרים: {verify.missing.map((m) => m.name).join(", ")}</p>}
      {s && (
        <p className="text-muted-foreground">
          בבורד עכשיו: {s.fills} פריטים להשלמה ({s.fillFields} שדות), {s.creates} רשומות ליצירה.
        </p>
      )}
    </div>
  );
}

export function MondayPullCard() {
  const [boardKey, setBoardKey] = useState(MONDAY_PULL.boards.find((b) => b.enabled)?.key || null);
  const [plan, setPlan] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [applied, setApplied] = useState(null);

  // בטעינה לא מסמנים כלום: הכתיבה ל-Base44 נבחרת שורה שורה (או "סימון הכל").
  const load = async (key = boardKey) => {
    setBusy(true);
    setError(null);
    try {
      const res = await previewMondayPull({ data: { board: key } });
      setPlan(res);
      setSelected(new Set());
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
  const toggle = (key, on) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const write = async () => {
    setConfirmOpen(false);
    setWriting(true);
    setError(null);
    try {
      const res = await applyMondayPull({ data: { board: plan.board.key, origin, picks: chosen.map((r) => ({ key: r.key, sig: r.sig })) } });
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
  const fills = chosen.filter((r) => r.kind === "fill").length;
  const creates = chosen.filter((r) => r.kind === "create").length;
  const blocked = plan?.truncated?.monday || plan?.truncated?.base44;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">יישור מ-Monday ל-Base44</h2>
        <p className="text-sm text-muted-foreground">
          בפריטים שמקושרים בעמודת base44, שדות שריקים ב-Base44 ומלאים ב-Monday מושלמים ב-Base44 (רק השדות שנפתחו לשלב הזה). פריט שקיים רק ב-Monday נוצר כרשומה חדשה ב-Base44, ועמודת
          base44 שלו נכתבת. ערך קיים ב-Base44 לא נדרס, ולא מוחקים. הכתיבה ל-Base44 בלי אוטומציות ובלי הודעות. רק בבורדי test_sync.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {MONDAY_PULL.boards.map((b) => (
          <Button key={b.key} size="sm" variant={boardKey === b.key ? "default" : "outline"} aria-pressed={boardKey === b.key} disabled={!b.enabled || busy || writing} onClick={() => choose(b.key)}>
            {boardName(b.key)}
            {!b.enabled && <span className="text-xs opacity-70">(אין מה ליישר)</span>}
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
                  הכתיבה נעצרה אחרי כ-{Math.round(applied.timeBudgetMs / 1000)} שניות, כדי שהתשובה תגיע בזמן. {count(applied.outOfTime, "שורה אחת לא נוסתה", "שורות לא נוסו")}: הן מופיעות ברשימה המעודכנת, ואפשר ליישר אותן עכשיו.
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
          <Button variant="outline" size="sm" onClick={() => downloadJson(applied, `monday-pull-${applied.at.slice(0, 19).replace(/[:T]/g, "-")}.json`)}>
            <Download className="size-4" aria-hidden />
            הורדת התוצאה (JSON)
          </Button>
        </div>
      )}

      {plan && (
        <div className="space-y-3">
          <p className="text-sm">
            {plan.board.name}: {s.fills} פריטים להשלמה ב-Base44 ({s.fillFields} שדות), {s.creates} רשומות ליצירה.
            {s.notLinked > 0 && ` ${s.notLinked} לא מקושרים ולכן לא מושלמים.`}
            {s.blocked > 0 && ` ${count(s.blocked, "פריט אחד", "פריטים")} בלי מה לכתוב (הסיבה ליד כל שדה).`}
            {s.rejectedCreates > 0 && ` ${count(s.rejectedCreates, "פריט אחד שקיים", "פריטים שקיימים")} רק ב-Monday לא נוצרים (לפי דוח הצל: חסרים שדות, כפילות או סטטוס).`}
          </p>
          {s.notPulled?.length > 0 && (
            <ul className="space-y-0.5 text-xs text-amber-800">
              {s.notPulled.map((f) => (
                <li key={f.field}>
                  {f.label}: לא נמשך בשלב הזה ({count(f.count, "שדה אחד", "שדות")}).
                </li>
              ))}
            </ul>
          )}
          {blocked && <p className="text-sm text-amber-800">הקריאה נעצרה במגבלה, ולכן אי אפשר לכתוב.</p>}

          {ready.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set(ready.slice(0, MAX).map((r) => r.key)))} disabled={writing}>
                  {ready.length > MAX ? `סימון ${MAX} הראשונות` : "סימון הכל"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelected(new Set())} disabled={writing}>
                  ניקוי
                </Button>
                {chosen.length > MAX && <span className="text-xs text-amber-800">עד {MAX} שורות בכל הרצה</span>}
                <Button className="ms-auto" onClick={() => setConfirmOpen(true)} disabled={!chosen.length || chosen.length > MAX || writing || busy || blocked}>
                  {writing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PenLine className="size-4" aria-hidden />}
                  כתיבת {count(chosen.length, "שורה אחת", "שורות")} ל-Base44
                </Button>
              </div>
              <ul className="space-y-2">
                {ready.map((r) => (
                  <PullRow key={r.key} row={r} boardId={plan.board.id} route={plan.route} selectable checked={selected.has(r.key)} onToggle={(on) => toggle(r.key, on === true)} />
                ))}
              </ul>
            </>
          )}

          {waiting.length > 0 && (
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer font-medium">לא נכתבים ({waiting.length}): לא מקושרים, אין מה לכתוב, או שאי אפשר ליצור</summary>
              <ul className="mt-2 space-y-2">
                {waiting.map((r) => (
                  <PullRow key={r.key} row={r} boardId={plan.board.id} route={plan.route} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לכתוב {count(chosen.length, "שורה אחת", "שורות")} ל-Base44?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  מבורד {plan?.board.name}: {count(fills, "השלמה אחת", "השלמות")} ו-{count(creates, "רשומה חדשה אחת", "רשומות חדשות")}. השרת בודק שוב רגע לפני, ואם משהו השתנה לא נכתב כלום.
                </p>
                <p>המסד ב-Base44 משותף לכל הבראנצ׳ים. ערך קיים לא נדרס.</p>
                {creates > 0 && <p>לכל רשומה חדשה נכתבת גם עמודת base44 בפריט ב-Monday.</p>}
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
