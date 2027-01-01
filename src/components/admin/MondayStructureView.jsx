// ── כלי פיתוח: קריאת מבנה הבורדים. נשאר גם ב-main (רפאל, 1.1), כבסיס להמשך פיתוח ניהול הסנכרון. ──
// קריאה בלבד של מבנה בורדי ה-test_sync (שם, עמודות, קבוצות) — בלי פריטים.
// אפשר לקרוא את כל הבורדים, בורד אחד מהרשימה, או בורד לפי מזהה ידני (רק בורד test_sync נקרא במלואו),
// ולהוריד JSON של הכול או של בורד אחד.
// לכל עמודת קישור ומראה מוצג לאיזה בורד היא מצביעה — כדי לזהות קישור שנשאר לעותק הקודם.
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ChevronDown, Copy, Download, Loader2, ScanSearch, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readMondayStructure } from "@/lib/monday-structure-fns";
import { LINK_COLUMN_TYPES, STRUCTURE_BOARDS, describeLinkedBoard, linkedBoardIds } from "@/lib/monday/structure-boards";

const ALL = "all";
const CUSTOM = "custom";
const jsonOf = (value) => JSON.stringify(value, null, 2);

function downloadJson(value, fileName) {
  const url = URL.createObjectURL(new Blob([jsonOf(value)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

// אותו מבנה JSON כמו בקריאה המלאה, רק עם בורד אחד.
const singleBoardJson = (result, row) => ({ ...result, scope: row.id, boards: [row] });

// מצב כל בורד אחרי הקריאה: תקין / שם שונה / לא חזר.
function statusOf(row) {
  if (!row.found) return { Icon: XCircle, tone: "text-destructive", text: "מאנדי לא החזיר את הבורד" };
  if (row.refused) return { Icon: AlertTriangle, tone: "text-amber-600", text: `הבורד "${row.actualName || "—"}" אינו בורד test_sync, ולכן המבנה לא נקרא` };
  if (!row.expectedName) return { Icon: CheckCircle2, tone: "text-emerald-600", text: "נקרא לפי מזהה" };
  if (!row.nameMatches) return { Icon: AlertTriangle, tone: "text-amber-600", text: `שם במאנדי: ${row.structure?.name || "—"}` };
  return { Icon: CheckCircle2, tone: "text-emerald-600", text: "השם תואם" };
}

const LINK_TONE = { test_sync: "text-emerald-700", previous: "text-amber-700", other: "text-muted-foreground" };

// עמודות הקישור והמראה של בורד, וכמה מהן לא מצביעות על בורד test_sync.
function linkSummary(columns) {
  const links = columns.filter((c) => LINK_COLUMN_TYPES.includes(c.type));
  const targets = links.flatMap((c) => linkedBoardIds(c).map(describeLinkedBoard));
  return {
    total: links.length,
    previous: targets.filter((t) => t.kind === "previous").length,
    other: targets.filter((t) => t.kind === "other").length,
    empty: links.filter((c) => linkedBoardIds(c).length === 0).length,
  };
}

function LinkedTo({ column }) {
  if (!LINK_COLUMN_TYPES.includes(column.type)) return null;
  const targets = linkedBoardIds(column).map(describeLinkedBoard);
  if (!targets.length) return <span className="text-destructive">לא מחובר לבורד</span>;
  return (
    <span className="flex flex-col">
      {targets.map((t) => (
        <span key={t.id} className={LINK_TONE[t.kind]}>{t.label}</span>
      ))}
    </span>
  );
}

function BoardRow({ row, result }) {
  const { Icon, tone, text } = statusOf(row);
  const open = row.found && !row.refused;
  const columns = row.structure?.columns || [];
  const groups = row.structure?.groups || [];
  const links = linkSummary(columns);
  const warnLinks = links.previous + links.other + links.empty;
  return (
    <li className="rounded-lg border bg-card">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-3">
          <Icon className={`mt-0.5 size-5 shrink-0 ${tone}`} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-medium break-words">{row.expectedName || row.actualName || "בורד לפי מזהה"}</p>
            <p className="text-xs text-muted-foreground"><span dir="ltr">{row.id}</span></p>
            <p className={`mt-1 text-sm ${tone}`}>{text}</p>
            {!row.found && result.keyUser && (
              <p className="mt-1 text-sm text-muted-foreground">
                כנראה שלמשתמש של מפתח ה-API, {result.keyUser.name || "בלי שם"} (<span dir="ltr">{result.keyUser.id}</span>), אין גישה לבורד, או
                שהמזהה שגוי.
              </p>
            )}
            {open && (
              <p className="mt-1 text-sm text-muted-foreground">
                {columns.length} עמודות · {groups.length} קבוצות
                {row.structure?.items_count != null && ` · ${row.structure.items_count} פריטים`}
              </p>
            )}
            {open && links.total > 0 && (
              <p className={`mt-1 text-sm ${warnLinks ? "text-amber-700" : "text-muted-foreground"}`}>
                {links.total} עמודות קישור ומראה
                {links.previous > 0 && ` · ${links.previous} מצביעות על עותק קודם`}
                {links.other > 0 && ` · ${links.other} מצביעות על בורד אחר`}
                {links.empty > 0 && ` · ${links.empty} לא מחוברות`}
                {!warnLinks && " · כולן מצביעות על בורדי test_sync"}
              </p>
            )}
          </div>
          {open && <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />}
        </summary>
        {open && (
          <div className="space-y-3 border-t p-3 text-sm">
            <Button variant="outline" size="sm" onClick={() => downloadJson(singleBoardJson(result, row), `monday-structure-${row.id}-${result.readAt.slice(0, 10)}.json`)}>
              <Download className="size-4" aria-hidden />
              הורדת JSON של הבורד
            </Button>
            <div>
              <p className="mb-1 font-medium">קבוצות</p>
              <p className="text-muted-foreground">{groups.map((g) => g.title).join(" · ") || "—"}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 pe-3 text-start font-normal">עמודה</th>
                    <th className="py-1 pe-3 text-start font-normal">סוג</th>
                    <th className="py-1 pe-3 text-start font-normal">מזהה</th>
                    <th className="py-1 text-start font-normal">מקושר ל</th>
                  </tr>
                </thead>
                <tbody>
                  {columns.map((c) => (
                    <tr key={c.id} className="border-t align-top">
                      <td className="py-1 pe-3">{c.title}</td>
                      <td className="py-1 pe-3"><span dir="ltr">{c.type}</span></td>
                      <td className="py-1 pe-3 text-muted-foreground"><span dir="ltr" className="break-all">{c.id}</span></td>
                      <td className="py-1"><LinkedTo column={c} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </details>
    </li>
  );
}

export function MondayStructureView() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [scope, setScope] = useState(ALL);
  const [customId, setCustomId] = useState("");
  const customValid = /^\d{1,20}$/.test(customId.trim());

  const read = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = scope === ALL ? {} : scope === CUSTOM ? { customBoardId: customId.trim() } : { boardId: scope };
      setResult(await readMondayStructure({ data }));
    } catch (e) {
      setError(e?.message || "הקריאה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(jsonOf(result));
      toast.success("ה-JSON הועתק");
    } catch {
      toast.error("ההעתקה נכשלה — אפשר להוריד את הקובץ במקום");
    }
  };

  const fileName = () => {
    const date = result.readAt.slice(0, 10);
    return result.scope && result.scope !== ALL ? `monday-structure-${result.scope}-${date}.json` : `monday-structure-${date}.json`;
  };

  // לפני הקריאה מוצגת רשימת הבורדים שייקראו — כדי לראות מראש מה ייקרא.
  const planned =
    scope === ALL
      ? STRUCTURE_BOARDS
      : scope === CUSTOM
        ? customValid
          ? [{ id: customId.trim(), name: "בורד לפי מזהה" }]
          : []
        : STRUCTURE_BOARDS.filter((b) => b.id === scope);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">מבנה הבורדים במאנדי</h1>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">כלי זמני לפיתוח</span>
        </div>
        <p className="text-sm text-muted-foreground">
          קריאה בלבד של בורדי ה-test_sync: שם הבורד, העמודות (כולל ההגדרות שלהן) והקבוצות. בלי פריטים ובלי נתוני לקוחות. בקריאה לפי מזהה
          נקרא קודם רק שם הבורד, והמבנה נקרא רק אם השם כולל test_sync.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          <span className="text-muted-foreground">מה לקרוא</span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            disabled={busy}
            className="h-9 max-w-full rounded-md border bg-background px-2 text-sm"
          >
            <option value={ALL}>כל הבורדים ({STRUCTURE_BOARDS.length})</option>
            {STRUCTURE_BOARDS.map((b) => (
              <option key={b.id} value={b.id}>{`${b.name} · ${b.id}`}</option>
            ))}
            <option value={CUSTOM}>מזהה אחר…</option>
          </select>
        </label>
        {scope === CUSTOM && (
          <label className="flex min-w-0 flex-col gap-1 text-sm">
            <span className="text-muted-foreground">מזהה הבורד (המספר בכתובת הבורד)</span>
            <input
              value={customId}
              onChange={(e) => setCustomId(e.target.value.replace(/\s/g, ""))}
              disabled={busy}
              inputMode="numeric"
              dir="ltr"
              placeholder="18445214542"
              aria-invalid={customId !== "" && !customValid}
              className="h-9 w-48 max-w-full rounded-md border bg-background px-2 text-left text-sm"
            />
          </label>
        )}
        <Button onClick={read} disabled={busy || (scope === CUSTOM && !customValid)}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanSearch className="size-4" aria-hidden />}
          {result ? "קריאה מחדש" : "קריאת המבנה"}
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={copy}>
              <Copy className="size-4" aria-hidden />
              העתקת JSON
            </Button>
            <Button variant="outline" onClick={() => downloadJson(result, fileName())}>
              <Download className="size-4" aria-hidden />
              הורדת JSON
            </Button>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {result?.basicFieldsOnly && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          מאנדי דחה חלק מהשדות, ולכן נקראו רק השדות הבסיסיים (מזהה, שם, סוג והגדרות של כל עמודה, וקבוצות).
        </p>
      )}

      <ul className="space-y-2">
        {result
          ? result.boards.map((row) => <BoardRow key={row.id} row={row} result={result} />)
          : planned.map((b) => (
              <li key={b.id} className="flex items-start gap-3 rounded-lg border bg-card p-3">
                <ScanSearch className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="font-medium break-words">{b.name}</p>
                  <p className="text-xs text-muted-foreground"><span dir="ltr">{b.id}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">ייקרא</p>
                </div>
              </li>
            ))}
      </ul>
    </div>
  );
}
