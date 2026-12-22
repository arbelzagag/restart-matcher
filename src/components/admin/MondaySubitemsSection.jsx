// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// תתי-הפריטים (Subitems) של כל בורד, כולל התוכן — כדי לבדוק אם הם משמשים בפועל או קיימים רק כברירת מחדל של מאנדי.
// התוכן נקרא רק מבורד ששמו מאשר שהוא ה-Subitems של הבורד הראשי שאושר. קריאה בלבד.
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Ban, CheckCircle2, ChevronDown, Copy, Download, ListTree, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readMondaySubitems } from "@/lib/monday-structure-fns";
import { SUBITEM_BOARDS } from "@/lib/monday/structure-boards";

const jsonOf = (result) => JSON.stringify(result, null, 2);

function statusOf(row) {
  if (!row.allowed) return { Icon: Ban, tone: "text-muted-foreground", text: "לא ברשימה המורשית — לא נקרא" };
  if (!row.found) return { Icon: XCircle, tone: "text-destructive", text: "מאנדי לא החזיר את הבורד" };
  if (!row.verified) return { Icon: AlertTriangle, tone: "text-amber-600", text: `שם לא צפוי: ${row.name || "—"} — התוכן לא נקרא` };
  if (row.error) return { Icon: XCircle, tone: "text-destructive", text: `קריאת התוכן נכשלה: ${row.error}` };
  return { Icon: CheckCircle2, tone: "text-emerald-600", text: `אומת: ${row.name}` };
}

// ערכים שאינם ריקים בתת-פריט, לפי שם העמודה.
function filledValues(item, columns) {
  const titleOf = new Map(columns.map((c) => [c.id, c.title]));
  return (item.column_values || [])
    .filter((v) => String(v.text ?? "").trim())
    .map((v) => ({ id: v.id, title: titleOf.get(v.id) || v.id, text: v.text }));
}

function SubitemsRow({ row }) {
  const { Icon, tone, text } = statusOf(row);
  const items = row.content?.items || [];
  return (
    <li className="rounded-lg border bg-card">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-3">
          <Icon className={`mt-0.5 size-5 shrink-0 ${tone}`} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-medium break-words">Subitems של {row.parentName}</p>
            <p className="text-xs text-muted-foreground"><span dir="ltr">{row.id}</span></p>
            <p className={`mt-1 text-sm break-words ${tone}`}>{text}</p>
            {row.content && (
              <p className="mt-1 text-sm text-muted-foreground">
                {items.length} תתי-פריטים · {row.columns.length} עמודות
                {row.content.truncated && " · הרשימה נחתכה"}
              </p>
            )}
          </div>
          {row.content && <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />}
        </summary>
        {row.content && (
          <div className="space-y-3 border-t p-3 text-sm">
            <div>
              <p className="mb-1 font-medium">עמודות</p>
              <p className="text-muted-foreground break-words">{row.columns.map((c) => `${c.title} (${c.type})`).join(" · ") || "—"}</p>
            </div>
            {items.length === 0 ? (
              <p className="text-muted-foreground">אין תתי-פריטים בבורד הזה.</p>
            ) : (
              <ul className="space-y-2">
                {items.map((item) => {
                  const values = filledValues(item, row.columns);
                  return (
                    <li key={item.id} className="rounded-md bg-muted/50 p-2">
                      <p className="font-medium break-words">{item.name || "(ללא שם)"}</p>
                      {item.parent_item && <p className="text-xs text-muted-foreground break-words">תחת: {item.parent_item.name}</p>}
                      {values.length > 0 ? (
                        <ul className="mt-1 space-y-0.5 text-xs">
                          {values.map((v) => (
                            <li key={v.id} className="break-words"><span className="text-muted-foreground">{v.title}:</span> {v.text}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-muted-foreground">אין ערכים בעמודות</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </details>
    </li>
  );
}

export function MondaySubitemsSection() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const read = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await readMondaySubitems());
    } catch (e) {
      setError(e?.message || "הקריאה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(jsonOf(result));
      toast.success("ה-JSON של תתי-הפריטים הועתק");
    } catch {
      toast.error("ההעתקה נכשלה — אפשר להוריד את הקובץ במקום");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([jsonOf(result)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `monday-subitems-${result.readAt.slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const rows = result?.boards || SUBITEM_BOARDS.map((b) => ({ ...b, pending: true }));

  return (
    <section className="space-y-3 border-t pt-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">תתי-פריטים (Subitems)</h2>
        <p className="text-sm text-muted-foreground">
          קריאה בלבד, כולל התוכן: שמות תתי-הפריטים, פריט האב וערכי העמודות. התוכן נקרא רק מבורד ששמו מאשר שהוא ה-Subitems של הבורד הראשי.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Button onClick={read} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ListTree className="size-4" aria-hidden />}
          {result ? "קריאה מחדש של תתי-הפריטים" : "קריאת תתי-הפריטים"}
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={copy}>
              <Copy className="size-4" aria-hidden />
              העתקת JSON של תתי-הפריטים
            </Button>
            <Button variant="outline" onClick={download}>
              <Download className="size-4" aria-hidden />
              הורדת JSON של תתי-הפריטים
            </Button>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <ul className="space-y-2">
        {rows.map((row) =>
          row.pending ? (
            <li key={row.id} className="flex items-start gap-3 rounded-lg border bg-card p-3">
              <ListTree className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0">
                <p className="font-medium break-words">Subitems של {row.parentName}</p>
                <p className="text-xs text-muted-foreground"><span dir="ltr">{row.id}</span></p>
                <p className="mt-1 text-sm text-muted-foreground">{row.allowed ? "ייקרא, כולל תוכן" : "לא ברשימה המורשית — לא ייקרא"}</p>
              </div>
            </li>
          ) : (
            <SubitemsRow key={row.id} row={row} />
          )
        )}
      </ul>
    </section>
  );
}
