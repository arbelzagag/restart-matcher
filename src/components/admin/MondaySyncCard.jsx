// ── חלק 4, סנכרון שוטף: תצוגה מקדימה וכפתור "סנכרון עכשיו". למנהל בלבד. ──
// בזוגות המקושרים: שדה ש-Base44 קובע נדחף ל-Monday; שדה ששני הצדדים עורכים עובר מהצד ששינה, לפי זיכרון הסנכרון האחרון.
// שינוי בשני הצדדים, ומחיקה בצד אחד — מוחזקים להחלטה. בלי בחירה של שורות: הסנכרון כותב את כל מה שמוכן.
import { useState } from "react";
import { ArrowLeft, CircleCheck, CircleSlash, Download, ExternalLink, ListChecks, Loader2, PauseCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { previewMondaySync, runMondaySync } from "@/lib/monday-sync-fns";
import { errorText, lostResponse } from "@/lib/monday/ui-errors";
import { SHADOW_BOARDS, mondayItemUrl } from "@/lib/monday/shadow/boards";

const boardName = (key) => SHADOW_BOARDS.find((b) => b.key === key)?.name || key;
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const shown = (v) => v || "ריק";
const WINNER = { base44: "Base44", monday: "Monday" };
const CONFLICT = { both_changed: "השתנה בשני הצדדים", no_memory: "אין זיכרון לשדה, ושני הצדדים מלאים" };

// ערך שעובר בגלל כלל ההתנגשות: הערך בצד השני נדרס.
function ConflictTag({ f, winner }) {
  if (!f.conflict) return null;
  return (
    <span className="rounded bg-amber-100 px-1.5 text-amber-900">
      התנגשות ({CONFLICT[f.conflict] || f.conflict}): {WINNER[winner] || winner} מכריע
    </span>
  );
}

const HOLD = {
  both_changed: "השתנה בשני הצדדים מאז הסנכרון האחרון",
  monday_cleared: "נמחק ב-Monday (מחיקה לא עוברת בשלב הזה)",
  base44_cleared: "נמחק ב-Base44 (מחיקה לא עוברת בשלב הזה)",
  no_memory: "שונה בשני הצדדים, ואין זיכרון של הסנכרון הקודם",
  memory_unavailable: "שונה בשני הצדדים, וזיכרון הסנכרון לא זמין",
  not_pullable: "השתנה ב-Monday, והשדה עוד לא נמשך ל-Base44",
  label_unknown: "השתנה ב-Monday לתווית שאין לה ערך ב-Base44",
  unsupported: "השתנה ב-Monday, וסוג העמודה עוד לא נמשך",
  not_pushed: "השתנה ב-Base44, והשדה לא נדחף בשלב הזה",
  base44_empty: "ריק ב-Base44 (משלימים ביישור, חלק 3)",
  undecided: "עוד לא הוחלט מי קובע בשדה הזה",
  base44_invalid: "הערך ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  monday_invalid: "הערך ב-Monday לא תקין. מתקנים ב-Monday",
  no_contact: "השתנה ב-Monday, ואין איש קשר מקושר ב-Base44 שאפשר לכתוב אליו",
  contact_missing: "איש הקשר המקושר לא נמצא ב-Base44",
  base44_rule: "Base44 לא מקבל את הערך",
  no_account: "השתנה ב-Monday, ואין לקוח מקושר ב-Base44 שאפשר לכתוב אליו",
  account_missing: "הלקוח המקושר לא נמצא ב-Base44",
  has_coordinates: "לפנייה יש מיקום במפה, והכתובת החדשה לא תתאים לו. מעדכנים ב-Base44",
  empty: "התרוקן ב-Monday",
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

function MemoryLine({ memory }) {
  if (!memory) return null;
  if (!memory.available)
    return (
      <p className="text-xs text-amber-800">
        זיכרון הסנכרון לא זמין{memory.error ? ` (${memory.error})` : ""}. הסנכרון ממלא רק שדות ריקים, ושדה מלא ושונה מוחזק.{memory.repairable ? " סנכרון שמסתיים בהצלחה שומר זיכרון חדש." : ""}
      </p>
    );
  if (!memory.pairs) return <p className="text-xs text-muted-foreground">עוד אין זיכרון לבורד הזה. הסנכרון הראשון ישמור אותו, גם אם אין מה לכתוב.</p>;
  return (
    <p className="text-xs text-muted-foreground">
      זיכרון: {memory.pairs} זוגות, נשמר {memory.syncedAt ? new Date(memory.syncedAt).toLocaleString("he-IL") : ""}.
    </p>
  );
}

function SyncRow({ row, boardId, route }) {
  return (
    <li className="space-y-1.5 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <a href={mondayItemUrl(boardId, row.itemId)} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 text-primary underline-offset-2 hover:underline">
          <span className="shrink-0 text-xs text-muted-foreground">Monday:</span>
          <bdi className="truncate">{row.name}</bdi>
          <ExternalLink className="size-3 shrink-0" aria-hidden />
        </a>
        <a href={`/${route}/${row.recordId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
          <span className="text-xs text-muted-foreground">Base44</span>
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </div>
      <ul className="space-y-0.5 text-xs">
        {row.push.map((f) => (
          <li key={`p-${f.field}`} className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-emerald-100 px-1.5 text-emerald-800">ל-Monday</span>
            <span className="text-muted-foreground">{f.label}:</span>
            <bdi className="text-muted-foreground">{shown(f.monday)}</bdi>
            <ArrowLeft className="size-3 text-muted-foreground" aria-label="יוחלף ב" />
            <bdi className="font-medium">{shown(f.base44)}</bdi>
            <ConflictTag f={f} winner="base44" />
          </li>
        ))}
        {row.pull.map((f) => (
          <li key={`l-${f.field}`} className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-sky-100 px-1.5 text-sky-800">ל-Base44</span>
            <span className="text-muted-foreground">{f.label}:</span>
            <bdi className="text-muted-foreground">{shown(f.base44)}</bdi>
            <ArrowLeft className="size-3 text-muted-foreground" aria-label="יוחלף ב" />
            <bdi className="font-medium">{shown(f.monday)}</bdi>
            <ConflictTag f={f} winner="monday" />
          </li>
        ))}
        {row.hold.map((f) => (
          <li key={`h-${f.field}`} className="flex flex-wrap items-center gap-1.5 text-amber-800">
            <PauseCircle className="size-3.5" aria-hidden />
            <span>{f.label}:</span>
            <span>
              Monday <bdi>{shown(f.monday)}</bdi>, Base44 <bdi>{shown(f.base44)}</bdi>. {HOLD[f.reason] || f.reason}
              {f.message && <span className="text-muted-foreground"> ({f.message})</span>}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}

function VerifyLine({ verify }) {
  if (!verify) return null;
  if (verify.error) return <p className="text-xs text-amber-800">האימות אחרי הכתיבה לא הצליח ({verify.error}). לחצו "רענון" ובדקו.</p>;
  if (verify.skipped) return <p className="text-xs text-amber-800">בהרצה הזו לא נעשה אימות ולא נשמר זיכרון, כדי שהתשובה תגיע בזמן. הרצה נוספת תשלים.</p>;
  const ok = verify.ok === verify.checked;
  return (
    <p className={`flex items-center gap-1 text-xs ${ok ? "text-emerald-700" : "text-amber-800"}`}>
      {ok ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleSlash className="size-3.5" aria-hidden />}
      אימות: {verify.ok} מתוך {verify.checked} נמצאו מסונכרנים בדוח צל חדש.
      {verify.missing?.length > 0 && ` לא נמצאו: ${verify.missing.map((m) => m.name).join(", ")}`}
    </p>
  );
}

export function MondaySyncCard() {
  const [boardKey, setBoardKey] = useState(MONDAY_SYNC.boards.find((b) => b.enabled)?.key || null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [applied, setApplied] = useState(null);

  const load = async (key = boardKey) => {
    setBusy(true);
    setError(null);
    try {
      setPlan(await previewMondaySync({ data: { board: key } }));
    } catch (e) {
      setError(errorText(e, { fallback: "הקריאה נכשלה" }));
    } finally {
      setBusy(false);
    }
  };

  const choose = (key) => {
    setBoardKey(key);
    setPlan(null);
    setApplied(null);
  };

  const run = async () => {
    setConfirmOpen(false);
    setWriting(true);
    setError(null);
    try {
      const res = await runMondaySync({ data: { board: plan.board.key, sig: plan.sig } });
      setApplied(res);
      await load(plan.board.key);
    } catch (e) {
      if (lostResponse(e)) {
        setPlan(null);
        setApplied(null);
      }
      setError(errorText(e, { write: true, fallback: "הסנכרון נכשל" }));
    } finally {
      setWriting(false);
    }
  };

  const s = plan?.summary;
  const blocked = plan?.truncated?.monday || plan?.truncated?.base44;
  const reasons = s ? Object.entries(s.reasons || {}) : [];
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">סנכרון שוטף (חלק 4)</h2>
        <p className="text-sm text-muted-foreground">
          בזוגות המקושרים בלבד. שדה ש-Base44 קובע בו נדחף ל-Monday. שדה ששני הצדדים עורכים עובר מהצד ששינה לצד השני, לפי זיכרון הסנכרון האחרון. בהתנגשות (שינוי בשני
          הצדדים, או שדה בלי זיכרון ששני צדדיו מלאים) — {WINNER[MONDAY_SYNC.conflict]} מכריע, והערך בצד השני נדרס. מחיקה בצד אחד מוחזקת. הכתיבה ל-Base44 בלי אוטומציות ובלי
          הודעות. יצירת פריטים ורשומות נשארת בכרטיסי הדחיפה והיישור. רק בבורדי test_sync.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {MONDAY_SYNC.boards.map((b) => (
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
          {applied.changed ? (
            <p className="font-medium text-amber-800">לא נכתב כלום: מאז התצוגה המקדימה משהו השתנה. בדקו את הרשימה המעודכנת.</p>
          ) : (
            <>
              <p className="font-medium">
                סונכרנו {applied.written} מתוך {applied.results.length} פריטים ({applied.board.name}).
                {applied.memorySaved?.saved ? ` הזיכרון נשמר (${applied.memorySaved.pairs} זוגות).` : " הזיכרון לא נשמר בהרצה הזו."}
              </p>
              {applied.memorySaved?.reason === "error" && (
                <p className="text-xs text-destructive">
                  שמירת הזיכרון נכשלה: {applied.memorySaved.error}. עד שתישמר, שדה מלא ושונה בשני הצדדים יוכרע שוב לפי כלל ההתנגשות.
                </p>
              )}
              {applied.outOfTime > 0 && (
                <p className="text-xs text-amber-800">
                  הכתיבה נעצרה אחרי כ-{Math.round(applied.timeBudgetMs / 1000)} שניות, כדי שהתשובה תגיע בזמן. {count(applied.outOfTime, "פריט אחד לא נוסה", "פריטים לא נוסו")}: הם ברשימה המעודכנת.
                </p>
              )}
              <VerifyLine verify={applied.verify} />
              <ul className="space-y-1">
                {applied.results
                  .filter((r) => r.status !== "written" || r.skipped.length)
                  .filter((r) => r.reason !== "time_budget")
                  .map((r) => {
                    const st = RESULT[r.status];
                    const Icon = st.icon;
                    return (
                      <li key={r.key} className="flex flex-wrap items-start gap-1.5 text-xs">
                        <Icon className={`mt-0.5 size-3.5 shrink-0 ${st.tone}`} aria-hidden />
                        <bdi>{r.name}</bdi>: {st.text}
                        {r.error && <span className="text-muted-foreground">({r.error})</span>}
                        {r.skipped.length > 0 && <span className="text-amber-800">לא נכתב ל-Monday: {r.skipped.map((x) => x.label).join(", ")}</span>}
                      </li>
                    );
                  })}
              </ul>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => downloadJson(applied, `monday-sync-${applied.at.slice(0, 19).replace(/[:T]/g, "-")}.json`)}>
            <Download className="size-4" aria-hidden />
            הורדת התוצאה (JSON)
          </Button>
        </div>
      )}

      {plan && (
        <div className="space-y-3">
          <p className="text-sm">
            {plan.board.name}: {s.pairs} זוגות מקושרים. {count(s.pushFields, "שדה אחד", "שדות")} ל-Monday, {count(s.pullFields, "שדה אחד", "שדות")} ל-Base44
            {s.held > 0 && `, ${count(s.held, "שדה אחד מוחזק", "שדות מוחזקים")}`}.{s.notLinked > 0 && ` ${s.notLinked} לא מקושרים ולכן לא מסונכרנים.`}
          </p>
          {s.conflicts > 0 && (
            <p className="text-sm text-amber-900">
              {count(s.conflicts, "שדה אחד עובר", "שדות עוברים")} בגלל התנגשות: {WINNER[plan.conflict] || plan.conflict} מכריע, והערך בצד השני יוחלף. מסומנים ברשימה.
            </p>
          )}
          <MemoryLine memory={plan.memory} />
          {reasons.length > 0 && (
            <ul className="space-y-0.5 text-xs text-amber-800">
              {reasons.map(([reason, n]) => (
                <li key={reason}>
                  מוחזק: {HOLD[reason] || reason} ({n}).
                </li>
              ))}
            </ul>
          )}
          {blocked && <p className="text-sm text-amber-800">הקריאה נעצרה במגבלה, ולכן אי אפשר לסנכרן.</p>}
          <Button onClick={() => setConfirmOpen(true)} disabled={writing || busy || blocked || (!s.rowsToWrite && plan.memory?.pairs > 0 && plan.memory.available)}>
            {writing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
            סנכרון עכשיו
          </Button>
          {plan.rows.length > 0 && (
            <ul className="space-y-2">
              {plan.rows.map((r) => (
                <SyncRow key={r.key} row={r} boardId={plan.board.id} route={plan.route} />
              ))}
            </ul>
          )}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לסנכרן את {plan?.board.name}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  {count(s?.pushFields || 0, "שדה אחד", "שדות")} ייכתבו ל-Monday ו-{count(s?.pullFields || 0, "שדה אחד", "שדות")} ל-Base44. שדות מוחזקים לא נכתבים. השרת בודק שוב רגע לפני,
                  ואם משהו השתנה לא נכתב כלום.
                </p>
                {s?.conflicts > 0 && (
                  <p>
                    {count(s.conflicts, "שדה אחד", "שדות")} בהתנגשות: {WINNER[plan.conflict] || plan.conflict} מכריע, והערך בצד השני יוחלף.
                  </p>
                )}
                <p>המסד ב-Base44 משותף לכל הבראנצ׳ים. אחרי הכתיבה נשמר זיכרון הסנכרון.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction onClick={run}>סנכרון</AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
