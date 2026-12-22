// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// לחיצה אחת קוראת את מבנה הבורדים (שם, עמודות, קבוצות) — קריאה בלבד, בלי פריטים.
// התוצאה מוצגת לבדיקה מהירה (האם כל מזהה החזיר את הבורד הצפוי) ונשמרת כ-JSON להעתקה או להורדה.
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Ban, CheckCircle2, ChevronDown, Copy, Download, Loader2, ScanSearch, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readMondayStructure } from "@/lib/monday-structure-fns";
import { STRUCTURE_BOARDS } from "@/lib/monday/structure-boards";
import { MondaySubitemsSection } from "@/components/admin/MondaySubitemsSection";

const jsonOf = (result) => JSON.stringify(result, null, 2);

// מצב כל בורד אחרי הקריאה: תקין / שם שונה / לא חזר / לא ברשימה המורשית.
function statusOf(row) {
  if (!row.allowed) return { Icon: Ban, tone: "text-muted-foreground", text: "לא ברשימה המורשית — לא נקרא" };
  if (!row.found) return { Icon: XCircle, tone: "text-destructive", text: "מאנדי לא החזיר את הבורד" };
  if (!row.nameMatches) return { Icon: AlertTriangle, tone: "text-amber-600", text: `שם במאנדי: ${row.structure?.name || "—"}` };
  return { Icon: CheckCircle2, tone: "text-emerald-600", text: "השם תואם" };
}

function BoardRow({ row }) {
  const { Icon, tone, text } = statusOf(row);
  const columns = row.structure?.columns || [];
  const groups = row.structure?.groups || [];
  return (
    <li className="rounded-lg border bg-card">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-3">
          <Icon className={`mt-0.5 size-5 shrink-0 ${tone}`} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-medium break-words">{row.expectedName}</p>
            <p className="text-xs text-muted-foreground"><span dir="ltr">{row.id}</span></p>
            <p className={`mt-1 text-sm ${tone}`}>{text}</p>
            {row.found && (
              <p className="mt-1 text-sm text-muted-foreground">
                {columns.length} עמודות · {groups.length} קבוצות
                {row.structure?.items_count != null && ` · ${row.structure.items_count} פריטים`}
              </p>
            )}
          </div>
          {row.found && <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />}
        </summary>
        {row.found && (
          <div className="space-y-3 border-t p-3 text-sm">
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
                    <th className="py-1 text-start font-normal">מזהה</th>
                  </tr>
                </thead>
                <tbody>
                  {columns.map((c) => (
                    <tr key={c.id} className="border-t">
                      <td className="py-1 pe-3">{c.title}</td>
                      <td className="py-1 pe-3"><span dir="ltr">{c.type}</span></td>
                      <td className="py-1 text-muted-foreground"><span dir="ltr" className="break-all">{c.id}</span></td>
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

  const read = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await readMondayStructure());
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

  const download = () => {
    const url = URL.createObjectURL(new Blob([jsonOf(result)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `monday-structure-${result.readAt.slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };

  // לפני הקריאה מוצגת רשימת הבורדים כפי שהיא בקוד — כדי לראות מראש מה ייקרא ומה לא.
  const rows = result?.boards || STRUCTURE_BOARDS.map((b) => ({ id: b.id, expectedName: b.name, allowed: b.allowed, found: false, pending: true }));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">מבנה הבורדים במאנדי</h1>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">כלי זמני לפיתוח</span>
        </div>
        <p className="text-sm text-muted-foreground">
          קריאה בלבד: שם הבורד, העמודות (כולל ההגדרות שלהן) והקבוצות. בלי פריטים ובלי נתוני לקוחות. נקראים רק בורדים מהרשימה המורשית.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Button onClick={read} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ScanSearch className="size-4" aria-hidden />}
          {result ? "קריאה מחדש" : "קריאת המבנה"}
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={copy}>
              <Copy className="size-4" aria-hidden />
              העתקת JSON
            </Button>
            <Button variant="outline" onClick={download}>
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
        {rows.map((row) =>
          row.pending ? (
            <li key={row.id} className="flex items-start gap-3 rounded-lg border bg-card p-3">
              {row.allowed ? <ScanSearch className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden /> : <Ban className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />}
              <div className="min-w-0">
                <p className="font-medium break-words">{row.expectedName}</p>
                <p className="text-xs text-muted-foreground"><span dir="ltr">{row.id}</span></p>
                <p className="mt-1 text-sm text-muted-foreground">{row.allowed ? "ייקרא" : "לא ברשימה המורשית — לא ייקרא"}</p>
              </div>
            </li>
          ) : (
            <BoardRow key={row.id} row={row} />
          )
        )}
      </ul>

      <MondaySubitemsSection />
    </div>
  );
}
