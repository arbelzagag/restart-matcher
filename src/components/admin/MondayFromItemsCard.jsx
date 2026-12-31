// ── פריטים חדשים מ-Monday (שלב 2, החלטה 18), במסך "מצב ובעיות" (/settings/monday). למנהל בלבד. ──
// פריטים בבורד המכירות שלא מקושרים לפנייה. פנייה לא נפתחת מהם לבד: "צור באפליקציה" פותח את הטופס "פנייה חדשה" מלא מהפריט,
// ובשמירה הפריט מקושר לפנייה. פריט שחסר בו פרט חובה ("ממתין להשלמת פרטים") — משלימים אותו קודם ב-Monday.
import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CircleAlert, ExternalLink, FilePlus, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mondayUnlinkedItems } from "@/lib/monday-auto-fns";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { MONDAY_SYNC_STATUS } from "@/lib/monday/sync/config";
import { errorText } from "@/lib/monday/ui-errors";

const BOARD = "sales";

function Tag({ children, tone = "muted" }) {
  const tones = { muted: "bg-muted text-muted-foreground", warn: "bg-amber-100 text-amber-900" };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

function ItemRow({ row, boardId, paused }) {
  const waiting = row.missing.length > 0;
  const matched = row.matchesRecord && row.matchesRecord !== "ambiguous";
  const blocked = waiting || matched || paused;
  return (
    <li className="space-y-1.5 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium">{row.name || "(בלי שם)"}</span>
        <Tag tone={waiting ? "warn" : "muted"}>{waiting ? MONDAY_SYNC_STATUS.labels.waiting : MONDAY_SYNC_STATUS.labels.unlinked}</Tag>
        {row.group && <span className="text-xs text-muted-foreground">{row.group}</span>}
      </div>
      {waiting && <p className="text-xs text-amber-800">חסר: {row.missing.join(", ")} — להשלים בפריט ב-Monday</p>}
      {matched && <p className="text-xs text-amber-800">מתאים לפנייה קיימת — לקשר בכרטיס הקישור, ולא לפתוח פנייה חדשה</p>}
      {row.matchesRecord === "ambiguous" && <p className="text-xs text-amber-800">דומה לפנייה קיימת (כנראה כפילות) — לבדוק לפני פתיחה</p>}
      {row.fields.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {row.fields.map((f) => `${f.label}: ${f.value}`).join(" · ")}
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button asChild size="sm" disabled={blocked}>
          {blocked ? (
            <span aria-disabled="true" className="pointer-events-none opacity-50">
              <FilePlus className="size-4" aria-hidden />
              צור באפליקציה
            </span>
          ) : (
            <Link to="/inquiries/from-monday/$itemId" params={{ itemId: row.itemId }}>
              <FilePlus className="size-4" aria-hidden />
              צור באפליקציה
            </Link>
          )}
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={mondayItemUrl(boardId, row.itemId)} target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" aria-hidden />
            פתיחה ב-Monday
          </a>
        </Button>
      </div>
    </li>
  );
}

// paused: בורד המכירות מושבת — אפשר לראות את הרשימה, ואי אפשר לפתוח פנייה (הפריט לא היה מתקשר אליה).
export function MondayFromItemsCard({ paused = false }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ loading: false, error: null, data: await mondayUnlinkedItems({ data: { board: BOARD } }) });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: errorText(error) }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const { data } = state;
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-[18px] font-bold text-foreground">פריטים חדשים מ-Monday{data?.total ? ` (${data.total})` : ""}</h2>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            פריטים בבורד המכירות שלא מקושרים לפנייה. "צור באפליקציה" פותח את הטופס "פנייה חדשה" מלא מהפריט, ובשמירה הם מתקשרים.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={load} disabled={state.loading}>
          {state.loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
          {state.loading ? "קורא מ-Monday…" : "רענון הרשימה"}
        </Button>
      </header>
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}
      {paused && data?.total > 0 && <p className="text-[13.5px] text-amber-800">הסנכרון של המכירות מושבת, ולכן אי אפשר לפתוח פנייה מפריט עד ההפעלה מחדש.</p>}
      {data && (
        <>
          {(data.total === 0 || data.truncated || data.total > data.items.length) && (
            <p className="text-[13.5px] text-muted-foreground">
              {data.total === 0 ? "אין פריטים לא מקושרים." : data.total > data.items.length ? `מוצגים ${data.items.length} הראשונים.` : ""}
              {data.truncated && " הקריאה נעצרה במגבלה, ולכן הרשימה חלקית."}
            </p>
          )}
          <ul className="space-y-2">
            {data.items.map((row) => (
              <ItemRow key={row.itemId} row={row} boardId={data.boardId} paused={paused} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
