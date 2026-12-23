// ── כלי פיתוח: בדיקה לפני מחיקה. קריאה בלבד — לא מוחק ולא משנה שום רשומה. ──
// מדביקים מזהים של פניות או לקוחות, ורואים לכל אחד כמה רשומות מצביעות עליו. המחיקה עצמה נעשית בלוח הבקרה של Base44.
import { useState } from "react";
import { AlertTriangle, CircleCheck, CircleHelp, ExternalLink, ListChecks, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { checkBeforeDelete } from "@/lib/delete-check-fns";
import { MAX_IDS, parseIds } from "@/lib/data-cleanup/references";

const STATUS = {
  clear: { icon: CircleCheck, tone: "text-emerald-700", text: "אין רשומות מצביעות" },
  referenced: { icon: AlertTriangle, tone: "text-amber-700", text: "יש רשומות מצביעות" },
  not_found: { icon: CircleHelp, tone: "text-muted-foreground", text: "המזהה לא נמצא (אולי כבר נמחק)" },
};

const day = (iso) => (iso ? new Date(iso).toLocaleDateString("he-IL") : null);

function CheckRow({ row }) {
  const s = STATUS[row.status];
  const Icon = s.icon;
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
      {row.refs.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs">
          {row.refs.map((r) => (
            <li key={`${r.entity}`}>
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

export function DeleteCheckCard() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const ids = parseIds(text);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await checkBeforeDelete({ data: { ids } }));
    } catch (e) {
      setError(e?.message || "הבדיקה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const s = result?.summary;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">בדיקה לפני מחיקה</h2>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">קריאה בלבד</span>
        </div>
        <p className="text-sm text-muted-foreground">
          מדביקים מזהים של פניות או לקוחות (אפשר גם קישורים או טבלה שלמה). לכל אחד מוצג כמה רשומות מצביעות עליו. Base44 לא מוחק אותן יחד איתו, אז
          רשומה כזו תישאר ותצביע על כלום. שום דבר לא נמחק כאן.
        </p>
      </header>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} dir="ltr" className="font-mono text-xs" placeholder="6b27cda9100435b5ab5ad9a2, …" disabled={busy} />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} disabled={busy || !ids.length || ids.length > MAX_IDS}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ListChecks className="size-4" aria-hidden />}
          בדיקה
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
          <ul className="space-y-2">
            {[...result.rows]
              .sort((a, b) => ["referenced", "not_found", "clear"].indexOf(a.status) - ["referenced", "not_found", "clear"].indexOf(b.status))
              .map((r) => (
                <CheckRow key={r.id} row={r} />
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}
