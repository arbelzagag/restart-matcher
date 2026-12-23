// ── כלי פיתוח: בדיקה לפני מחיקה, ומחיקה. למנהל בלבד. ──
// מדביקים מזהים של פניות או לקוחות. הבדיקה (קריאה בלבד) מראה לכל אחד כמה רשומות מצביעות עליו, ואיפה הפנייה בלוח הראשי.
// מחיקה אפשרית רק כשאף רשומה ברשימה לא חסומה, ואחרי אישור. השרת בודק שוב רגע לפני, ומוחק הכל או כלום.
import { useState } from "react";
import { AlertTriangle, CircleCheck, CircleHelp, Download, ExternalLink, LayoutDashboard, ListChecks, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { checkBeforeDelete, deleteCheckedRecords } from "@/lib/delete-check-fns";
import { MAX_IDS, parseIds } from "@/lib/data-cleanup/references";
import { BOARD_SHOWN } from "@/lib/data-cleanup/board-place";
import { BOARD_GROUPS } from "@/lib/board-groups";

const STATUS = {
  clear: { icon: CircleCheck, tone: "text-emerald-700", text: "אין רשומות מצביעות" },
  referenced: { icon: AlertTriangle, tone: "text-amber-700", text: "יש רשומות מצביעות" },
  not_found: { icon: CircleHelp, tone: "text-muted-foreground", text: "המזהה לא נמצא (אולי כבר נמחק)" },
};
const ORDER = ["referenced", "not_found", "clear"];

// "פנייה אחת" / "3 פניות" / "0 פניות".
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const day = (iso) => (iso ? new Date(iso).toLocaleDateString("he-IL") : null);
const shownFrom = new Date(`${BOARD_SHOWN.from}T00:00:00`).toLocaleDateString("he-IL");

// המקום בלוח הראשי, כמו שהלוח מציג.
function boardText(b) {
  if (!b.visible) return { on: false, text: `לא בלוח הראשי: הלוח מציג רק פניות שנוצרו מ-${shownFrom}, או של TEST ו-TEST1` };
  if (b.boardState === "closed") return { on: false, text: "לא בלוח הראשי: סגורה" };
  if (b.boardState === "unknown") return { on: false, text: "לא בלוח הראשי: צירוף סטטוסים לא מוכר" };
  if (b.boardState === "done") return { on: true, text: "בלוח הראשי, ב\"הרצאות שהתקיימו\", רק אם ההרצאה התקיימה לאחרונה" };
  const group = BOARD_GROUPS.find((g) => g.lanes.some((l) => l.status === b.stage));
  const lane = group?.lanes.find((l) => l.status === b.stage);
  return { on: true, text: group ? `בלוח הראשי: ${group.title}, ${lane.label}` : `בלוח הראשי: ${b.stage}` };
}

// סינון רשימת התוצאות לפי הלוח הראשי. לקוח או מזהה שלא נמצא נחשבים "לא בלוח".
const onBoard = (row) => Boolean(row.board && boardText(row.board).on);
const BOARD_FILTERS = [
  { key: "all", label: "הכל", test: () => true },
  { key: "on", label: "בלוח הראשי", test: onBoard },
  { key: "off", label: "לא בלוח הראשי", test: (r) => !onBoard(r) },
];

function downloadJson(value, fileName) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}

function CheckRow({ row }) {
  const s = STATUS[row.status];
  const Icon = s.icon;
  const board = row.board ? boardText(row.board) : null;
  return (
    <li className="rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Icon className={`size-4 shrink-0 ${s.tone}`} aria-hidden />
        {row.label && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{row.label}</span>}
        <bdi className="font-medium">{row.name || "(בלי שם)"}</bdi>
        {row.created && <span className="text-xs text-muted-foreground">תאריך יצירה: {day(row.created)}</span>}
        {row.url ? (
          <a href={row.url} target="_blank" rel="noreferrer" className="ms-auto inline-flex items-center gap-1 font-mono text-xs text-primary underline-offset-2 hover:underline">
            {row.id.slice(-6)}
            <ExternalLink className="size-3" aria-hidden />
          </a>
        ) : (
          <span className="ms-auto font-mono text-xs text-muted-foreground">{row.id}</span>
        )}
      </div>
      <p className={`mt-1 text-xs ${s.tone}`}>{s.text}</p>
      {board && (
        <p className={`mt-1 flex items-center gap-1 text-xs ${board.on ? "text-sky-800" : "text-muted-foreground"}`}>
          <LayoutDashboard className="size-3 shrink-0" aria-hidden />
          {board.text}
        </p>
      )}
      {row.refs.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs">
          {row.refs.map((r) => (
            <li key={r.entity}>
              <bdi>{r.label}</bdi>: {r.count}
              {r.inList > 0 && <span className="text-muted-foreground"> (ועוד {r.inList} שגם הן ברשימה למחיקה)</span>}
              {r.ids.length > 0 && <span className="block break-all font-mono text-muted-foreground">{r.entity}: {r.ids.join(", ")}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const DONE_TEXT = {
  done: "המחיקה הושלמה.",
  stopped: "המחיקה נעצרה באמצע בגלל שגיאה. מה שנמחק מפורט למטה; אפשר להריץ שוב את הבדיקה ואת המחיקה.",
  blocked: "לא נמחק כלום: בבדיקה החוזרת נמצאו ברשימה רשומות שמצביעים עליהן.",
  changed: "לא נמחק כלום: מאז הבדיקה מספר הרשומות למחיקה השתנה. צריך לבדוק שוב.",
  truncated: "לא נמחק כלום: הקריאה נעצרה במגבלה, ולכן אי אפשר לוודא שאין רשומות מצביעות.",
  nothing: "לא נמחק כלום: אין ברשימה רשומות שנמצאו.",
};

function DeleteResult({ res }) {
  const ok = res.status === "done";
  return (
    <div role="status" className={`space-y-2 rounded-lg border p-3 text-sm ${ok ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
      <p className="font-medium">{DONE_TEXT[res.status] || res.status}</p>
      {res.deleted.length > 0 && <p>נמחקו {res.deleted.length}: {res.deleted.map((d) => d.name || d.id).join(" · ")}</p>}
      {res.failed && (
        <p className="text-destructive">
          נכשלה: <bdi>{res.failed.name || res.failed.id}</bdi> ({res.failed.error})
        </p>
      )}
      {res.notAttempted?.length > 0 && <p>לא נוסו {res.notAttempted.length}: {res.notAttempted.map((d) => d.name || d.id).join(" · ")}</p>}
      {res.skipped?.length > 0 && <p className="text-muted-foreground">דולגו {res.skipped.length} מזהים שלא נמצאו.</p>}
      {res.backup?.length > 0 && (
        <div className="space-y-1">
          <Button variant="outline" size="sm" onClick={() => downloadJson(res, `deleted-${res.at.slice(0, 19).replace(/[:T]/g, "-")}.json`)}>
            <Download className="size-4" aria-hidden />
            הורדת גיבוי של מה שנמחק (JSON)
          </Button>
          <p className="text-xs text-muted-foreground">הגיבוי כולל את הרשומות המלאות, עם פרטים אישיים. הוא לא נשמר בשום מקום אחר.</p>
        </div>
      )}
    </div>
  );
}

export function DeleteCheckCard() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [checked, setChecked] = useState([]);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteRes, setDeleteRes] = useState(null);
  const [boardFilter, setBoardFilter] = useState("all");
  const ids = parseIds(text);

  const run = async () => {
    setBusy(true);
    setError(null);
    setDeleteRes(null);
    setBoardFilter("all");
    try {
      setResult(await checkBeforeDelete({ data: { ids } }));
      setChecked(ids);
    } catch (e) {
      setError(e?.message || "הבדיקה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const s = result?.summary;
  const rows = result?.rows || [];
  const toDelete = rows.filter((r) => r.status === "clear");
  const opps = toDelete.filter((r) => r.entity === "Opportunity").length;
  const accounts = toDelete.filter((r) => r.entity === "Account").length;
  // המחיקה רק על הרשימה שנבדקה. שינוי בתיבה מחייב בדיקה חוזרת.
  const stale = result && ids.join(",") !== checked.join(",");
  const canDelete = result && !stale && !deleteRes && !result.truncated.length && s.referenced === 0 && toDelete.length > 0;

  const remove = async () => {
    setConfirmOpen(false);
    setDeleting(true);
    setError(null);
    try {
      setDeleteRes(await deleteCheckedRecords({ data: { ids: checked, expected: toDelete.length } }));
    } catch (e) {
      setError(e?.message || "המחיקה נכשלה");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">בדיקה לפני מחיקה</h2>
        <p className="text-sm text-muted-foreground">
          מדביקים מזהים של פניות או לקוחות (אפשר גם קישורים או טבלה שלמה). הבדיקה רק קוראת: לכל אחד מוצג כמה רשומות מצביעות עליו, ואיפה הפנייה בלוח
          הראשי. Base44 לא מוחק רשומות מצביעות יחד עם מה שנמחק, ולכן מחיקה אפשרית רק כשאף רשומה ברשימה לא חסומה.
        </p>
      </header>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} dir="ltr" className="font-mono text-xs" placeholder="6b27cda9100435b5ab5ad9a2, …" disabled={busy || deleting} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} disabled={busy || deleting || !ids.length || ids.length > MAX_IDS}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ListChecks className="size-4" aria-hidden />}
          {result ? "בדיקה חוזרת" : "בדיקה"}
        </Button>
        <span className="text-xs text-muted-foreground">
          {ids.length ? `${ids.length} מזהים` : "לא זוהו מזהים"}
          {ids.length > MAX_IDS && ` · עד ${MAX_IDS} בכל בדיקה`}
        </span>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {deleteRes && <DeleteResult res={deleteRes} />}
      {result && (
        <div className="space-y-2">
          <p className="text-sm">
            {s.clear} בלי רשומות מצביעות · {s.referenced} עם רשומות מצביעות · {s.notFound} לא נמצאו
          </p>
          {result.truncated.length > 0 && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">
              הקריאה נעצרה במגבלה ב: {result.truncated.join(", ")}. ייתכן שחסרות רשומות; כדאי לבדוק פחות מזהים בכל פעם.
            </p>
          )}
          {!deleteRes && toDelete.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 p-3">
              <Button variant="destructive" onClick={() => setConfirmOpen(true)} disabled={!canDelete || deleting}>
                {deleting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
                מחיקה ({toDelete.length})
              </Button>
              <span className="text-xs text-muted-foreground">
                {stale
                  ? "הרשימה בתיבה השתנתה מאז הבדיקה. צריך לבדוק שוב."
                  : s.referenced > 0
                    ? `אי אפשר למחוק: ל-${s.referenced} ברשימה יש רשומות מצביעות. אפשר להוציא אותן מהרשימה ולבדוק שוב.`
                    : "הכל או כלום: אם רשומה אחת חסומה בבדיקה החוזרת, לא נמחק כלום."}
              </span>
            </div>
          )}
          {/* הסינון משפיע רק על התצוגה. המחיקה תמיד על כל הרשימה שנבדקה. */}
          <div role="group" aria-label="סינון לפי הלוח הראשי" className="flex flex-wrap items-center gap-1">
            <LayoutDashboard className="size-4 text-muted-foreground" aria-hidden />
            {BOARD_FILTERS.map((f) => (
              <Button key={f.key} size="sm" variant={boardFilter === f.key ? "default" : "outline"} aria-pressed={boardFilter === f.key} onClick={() => setBoardFilter(f.key)}>
                {f.label} ({rows.filter(f.test).length})
              </Button>
            ))}
          </div>
          <ul className="space-y-2">
            {rows
              .filter(BOARD_FILTERS.find((f) => f.key === boardFilter).test)
              .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
              .map((r) => (
                <CheckRow key={r.id} row={r} />
              ))}
          </ul>
        </div>
      )}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl" className="text-right">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>למחוק {count(toDelete.length, "רשומה אחת", "רשומות")}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 leading-relaxed">
                <p>
                  למחיקה: {count(opps, "פנייה אחת", "פניות")}, {count(accounts, "לקוח אחד", "לקוחות")}. קודם נמחקות הפניות ואחר כך הלקוחות. השרת יבדוק שוב רגע לפני, ואם משהו השתנה לא יימחק כלום.
                </p>
                <p>המסד משותף לכל הבראנצ'ים, ולכן הרשומות יימחקו לכולם. אחרי המחיקה אפשר להוריד גיבוי של הרשומות שנמחקו.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              מחיקה
            </AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
