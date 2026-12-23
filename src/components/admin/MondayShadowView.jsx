// ── כלי פיתוח: דוח צל. קריאה בלבד — מראה מה הסנכרון היה עושה, בלי לכתוב לאף צד. ──
// בוחרים בורד test_sync, מריצים, ורואים: מה הותאם, איפה יש הבדלים, מה היה נוצר ומה נדחה.
// הורדת JSON מלאה: הדוח והנתונים כפי שנקראו (בבורדי test_sync הפרטים פיקטיביים).
// יש גם הורדה בלי פרטים אישיים (מזהים, שדות, פעולות וקודי בעיה בלבד) — לשימוש בבורדים האמיתיים.
// בבורדים של Monday (תשלומים, גבייה) ובמשובים (mode: "linked") הדוח מראה קישורים ומראות, לא התאמה ויצירה.
import { useState } from "react";
import { AlertTriangle, ChevronDown, Download, ExternalLink, Loader2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readMondayShadow } from "@/lib/monday-shadow-fns";
import { SHADOW_BOARDS, mondayItemUrl } from "@/lib/monday/shadow/boards";
import { ACTION_LABELS, FIELD_LABELS, MATCH_LABELS, exportableReport, problemText } from "@/lib/monday/shadow/report";

const fileBase = (result) => `monday-shadow-${result.board.key}-${result.readAt.slice(0, 10)}`;

function downloadJson(value, fileName) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

const ACTION_TONE = {
  update_monday: "bg-sky-100 text-sky-800",
  clear_monday: "bg-sky-100 text-sky-800",
  fill_base44: "bg-violet-100 text-violet-800",
  fill_once: "bg-violet-100 text-violet-800",
  create_base44: "bg-emerald-100 text-emerald-800",
  create_monday: "bg-emerald-100 text-emerald-800",
  reject_create: "bg-destructive/10 text-destructive",
  hold_create: "bg-amber-100 text-amber-800",
  via_link: "bg-sky-100 text-sky-800",
};
const chip = (action) => ACTION_TONE[action] || "bg-muted text-muted-foreground";

function Tile({ label, value, tone = "" }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className={`text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

const Empty = () => <span className="text-muted-foreground">ריק</span>;
// כותרת הצד בטלפון. מבודדת מהערך, כדי שמייל באנגלית לא יתערבב בה.
const Side = ({ label }) => (
  <span className="me-1 text-xs text-muted-foreground sm:hidden">
    <bdi>{label}</bdi>:
  </span>
);
// בטלפון כל שדה מוצג כשורות זו מתחת לזו; ממסך בינוני ומעלה — כטבלה בארבע עמודות.
const GRID = "sm:grid sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,11rem)] sm:gap-3";

function FieldsTable({ fields }) {
  if (!fields.length) return null;
  return (
    <div className="text-sm">
      <div className={`hidden pb-1 text-xs text-muted-foreground ${GRID}`} aria-hidden>
        <span>שדה</span>
        <span>ב-Monday</span>
        <span>ב-Base44</span>
        <span>מה היה קורה</span>
      </div>
      <ul>
        {fields.map((f) => (
          <li key={f.field} data-field={f.field} className={`border-t py-1.5 ${GRID}`}>
            <span className="font-medium break-words sm:font-normal">{f.label || FIELD_LABELS[f.field] || f.field}</span>
            <span className="block break-words [overflow-wrap:anywhere]">
              <Side label="ב-Monday" />
              {f.monday == null ? <Empty /> : <bdi>{f.monday}</bdi>}
              {f.mondayDefault && <span className="text-xs text-muted-foreground"> (ברירת מחדל, לא נבחר)</span>}
            </span>
            <span className="block break-words [overflow-wrap:anywhere]">
              <Side label="ב-Base44" />
              {f.base44 == null ? <Empty /> : <bdi>{f.base44}</bdi>}
              {f.defaulted && <span className="text-xs text-muted-foreground"> (ברירת מחדל)</span>}
            </span>
            <span className="block text-muted-foreground">
              {ACTION_LABELS[f.action] || f.action}
              {f.write && (
                <span className="block text-xs">
                  ייכתב: <bdi>{f.write}</bdi>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const linkClass = "inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline";

// לאן הפריט מקושר: הפריט בבורד האחר ב-Monday, והרשומה שלו ב-Base44.
function Links({ links }) {
  return (
    <ul className="space-y-1 text-sm" data-links>
      {links.map((l, i) => (
        <li key={`${l.key}-${l.mondayItemId || l.base44Id || i}`} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-muted-foreground">
            <bdi>{l.label}</bdi>:
          </span>
          {l.mondayItemId && (
            <a href={mondayItemUrl(l.mondayBoardId, l.mondayItemId)} target="_blank" rel="noreferrer" className={linkClass}>
              <ExternalLink className="size-3.5" aria-hidden />
              <bdi>{l.mondayName || l.mondayItemId}</bdi>
            </a>
          )}
          {l.base44Url ? (
            <a href={l.base44Url} target="_blank" rel="noreferrer" className={linkClass}>
              <ExternalLink className="size-3.5" aria-hidden />
              Base44: <bdi>{l.base44Name || "רשומה"}</bdi>
            </a>
          ) : (
            <span className="text-destructive">לא הותאם ל-Base44</span>
          )}
          {l.match && (
            <span className="text-xs text-muted-foreground">
              {MATCH_LABELS[l.match] || l.match}
              {l.confirm ? " · צריך אישור" : ""}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Row({ row, boardId }) {
  return (
    <li className="space-y-2 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium break-words">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            {[row.match && MATCH_LABELS[row.match], row.group].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {row.mondayItemId && (
            <a href={mondayItemUrl(boardId, row.mondayItemId)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
              <ExternalLink className="size-3.5" aria-hidden />
              Monday
            </a>
          )}
          {row.base44Url && (
            <a href={row.base44Url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
              <ExternalLink className="size-3.5" aria-hidden />
              Base44
            </a>
          )}
        </div>
      </div>
      {row.links?.length > 0 && <Links links={row.links} />}
      {row.actions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {row.actions.map((a) => (
            <span key={a} className={`rounded-full px-2 py-0.5 text-xs ${chip(a)}`}>{ACTION_LABELS[a] || a}</span>
          ))}
        </div>
      )}
      {row.problems.length > 0 && (
        <ul className="space-y-1 text-sm text-amber-800">
          {row.problems.map((p, i) => (
            <li key={`${p.code}-${i}`} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {p.field || p.label ? `${p.label || FIELD_LABELS[p.field] || p.field}: ` : ""}
                {problemText(p)}
                {p.mondayItemId && (
                  <a href={mondayItemUrl(p.mondayBoardId || boardId, p.mondayItemId)} target="_blank" rel="noreferrer" className="ms-2 inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline">
                    <ExternalLink className="size-3" aria-hidden />
                    הפריט ב-Monday
                  </a>
                )}
                {p.urls?.map((u, k) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" className="ms-2 inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline">
                    <ExternalLink className="size-3" aria-hidden />
                    רשומה {k + 1}
                  </a>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <FieldsTable fields={row.fields} />
    </li>
  );
}

// קבוצת שורות מתקפלת. ריקה — לא מוצגת.
function Section({ title, hint, rows, boardId, open = false }) {
  if (!rows.length) return null;
  return (
    <details className="group rounded-lg border" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3">
        <span>
          <bdi className="font-medium">{title}</bdi>
          <span className="ms-2 rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{rows.length}</span>
          {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="space-y-2 border-t p-3">
        {rows.map((r) => (
          <Row key={`${r.kind}-${r.mondayItemId || ""}-${r.base44Id || ""}`} row={r} boardId={boardId} />
        ))}
      </ul>
    </details>
  );
}

export function MondayShadowView() {
  const [boardKey, setBoardKey] = useState(SHADOW_BOARDS.find((b) => b.ready)?.key);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await readMondayShadow({ data: { board: boardKey } }));
    } catch (e) {
      setError(e?.message || "הדוח נכשל");
    } finally {
      setBusy(false);
    }
  };

  const s = result?.summary;
  const linked = result?.mode === "linked";
  const rowsOf = (kind, pick = () => true) => (result?.rows || []).filter((r) => r.kind === kind && pick(r));
  const byMatch = s ? Object.entries(s.byMatch).map(([k, n]) => `${n} ${MATCH_LABELS[k] || k}`).join(" · ") : "";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">דוח צל: סנכרון Monday ו-Base44</h1>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">קריאה בלבד · כלי לפיתוח</span>
        </div>
        <p className="text-sm text-muted-foreground">
          הדוח קורא בורד test_sync ואת הרשומות ב-Base44, ומראה מה הסנכרון היה עושה. שום דבר לא נכתב, לא ב-Monday ולא ב-Base44.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          <span className="text-muted-foreground">בורד</span>
          <select
            value={boardKey}
            onChange={(e) => {
              setBoardKey(e.target.value);
              setResult(null);
            }}
            disabled={busy}
            className="h-9 max-w-full rounded-md border bg-background px-2 text-sm"
          >
            {SHADOW_BOARDS.map((b) => (
              <option key={b.key} value={b.key} disabled={!b.ready}>
                {b.ready ? b.name : `${b.name} (בהמשך)`}
              </option>
            ))}
          </select>
        </label>
        <Button onClick={run} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanSearch className="size-4" aria-hidden />}
          {result ? "הרצה מחדש" : "הרצת דוח צל"}
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={() => downloadJson(result, `${fileBase(result)}.json`)}>
              <Download className="size-4" aria-hidden />
              הורדת JSON
            </Button>
            <Button variant="ghost" size="sm" onClick={() => downloadJson(exportableReport(result), `${fileBase(result)}-no-personal.json`)}>
              בלי פרטים אישיים
            </Button>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-4">
          {linked ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Tile label="פריטים ב-Monday" value={s.mondayItems} />
              <Tile label={s.linkedConfirm ? `מקושרים לרשומה ב-Base44 (${s.linkedConfirm} כהצעה)` : "מקושרים לרשומה ב-Base44"} value={s.linked} tone="text-emerald-700" />
              <Tile label="קישור שלא הותאם ל-Base44" value={s.unresolved} tone={s.unresolved ? "text-destructive" : ""} />
              <Tile label="בלי קישור" value={s.noLink} tone={s.noLink ? "text-amber-700" : ""} />
              <Tile label="ישתנו במראה אחרי הסנכרון" value={s.viaLink} />
              <Tile label="שונים מ-Base44 (לבדיקה בלבד)" value={s.infoDiff ?? 0} />
            </div>
          ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile label="פריטים ב-Monday" value={s.mondayItems} />
            <Tile label={s.base44OnBoard !== s.base44Records ? `רשומות ב-Base44 (${s.base44OnBoard} שייכות לבורד)` : "רשומות ב-Base44"} value={s.base44Records} />
            <Tile label={`הותאמו (${s.matchedChanged} עם הבדלים)`} value={s.matched} tone="text-emerald-700" />
            <Tile label="התאמות כפולות" value={s.conflicts} tone={s.conflicts ? "text-destructive" : ""} />
            <Tile label={`רק ב-Monday (${s.mondayOnlyRejected} לא ייווצרו)`} value={s.mondayOnly} />
            <Tile label={s.base44OnlyHeld ? `רק ב-Base44 (${s.base44OnlyHeld} ממתינות לבירור כפילות)` : "רק ב-Base44"} value={s.base44Only} />
            <Tile label="הצעות קישור (צריך אישור)" value={s.needsConfirmation ?? 0} tone={s.needsConfirmation ? "text-amber-700" : ""} />
            {s.mondayOnlyAmbiguous > 0 && <Tile label="מתאימים לכמה רשומות (כפילות ב-Base44)" value={s.mondayOnlyAmbiguous} tone="text-destructive" />}
          </div>
          )}
          {byMatch && <p className="text-sm text-muted-foreground">{linked ? "איך הותאמו הפריטים המקושרים" : "איך הותאמו"}: {byMatch}</p>}
          {!linked && s.previousCopyLinks > 0 && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              {s.previousCopyLinks} רשומות ב-Base44 מקושרות היום לפריטים שלא נמצאים בבורד הזה (עותק קודם, או בורד אחר). בסנכרון הן יקושרו לפריטים בבורד ה-test_sync.
            </p>
          )}
          {(result.truncated?.monday || result.truncated?.base44) && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              הקריאה נעצרה במגבלת הכמות{result.truncated.monday ? " ב-Monday" : ""}
              {result.truncated.base44 ? ` ב-Base44 (${(result.truncated.base44Entities || []).join(", ")})` : ""}, ולכן ייתכן שחסרות שורות בדוח.
            </p>
          )}
          {result.truncated?.relationsBasic && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              Monday לא החזיר את שמות הפריטים המקושרים, ולכן עמודות הקישור הושוו לפי מזהה בלבד.
            </p>
          )}
          {result.checks?.length > 0 && (
            <details className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" open={result.checks.length <= 5}>
              <summary className="flex cursor-pointer items-center gap-1.5 font-medium">
                <AlertTriangle className="size-4 shrink-0" aria-hidden />
                בדיקות כלליות על הבורד ({result.checks.length})
              </summary>
              <ul className="mt-2 space-y-1">
                {result.checks.map((c, i) => (
                  <li key={`${c.code}-${i}`} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>{c.text}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {result.notes?.length > 0 && (
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer text-muted-foreground">מה הדוח לא בודק בבורד הזה ({result.notes.length})</summary>
              <ul className="mt-2 list-disc space-y-1 ps-5">
                {result.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </details>
          )}

          {linked ? (
            <div className="space-y-2">
              <Section title="בעיות קישור" hint="אין פריט מקושר, או שהפריט המקושר לא הותאם ל-Base44 (או רק כהצעה)" rows={rowsOf("linked", (r) => r.flagged)} boardId={result.board.id} open />
              <Section title="ישתנו במראה" hint="המראה יציג את הערך של Base44 אחרי שבורד המקור יתעדכן" rows={rowsOf("linked", (r) => !r.flagged && r.changed)} boardId={result.board.id} />
              <Section title="שונים מ-Base44, לבדיקה בלבד" hint="הסנכרון לא משנה את הערכים האלה" rows={rowsOf("linked", (r) => !r.flagged && !r.changed && r.infoDiff)} boardId={result.board.id} />
              <Section title="תקינים" rows={rowsOf("linked", (r) => !r.flagged && !r.changed && !r.infoDiff)} boardId={result.board.id} />
            </div>
          ) : (
          <div className="space-y-2">
            <Section title="הותאמו, עם הבדלים" hint="Base44 קובע כשיש סתירה. שדה ששני הצדדים עורכים וריק ב-Base44 — מושלם מ-Monday" rows={rowsOf("pair", (r) => r.changed)} boardId={result.board.id} open />
            <Section title="התאמות כפולות" hint="כמה פריטים מתאימים לאותה רשומה, ולכן אף אחד מהם לא קושר" rows={rowsOf("conflict")} boardId={result.board.id} open />
            <Section title="רק ב-Monday" hint="נוצר ב-Base44 רק כשיש את שדות החובה, ובסטטוס שמותר לפי המסמך" rows={rowsOf("monday_only")} boardId={result.board.id} />
            <Section title="רק ב-Base44" hint="רשומה ששייכת לבורד ולא הותאמה — נדחפת ל-Monday כפריט חדש" rows={rowsOf("base44_only")} boardId={result.board.id} />
            <Section title="הותאמו, בלי הבדלים" rows={rowsOf("pair", (r) => !r.changed)} boardId={result.board.id} />
          </div>
          )}
        </div>
      )}
    </div>
  );
}
