// ── פריטים חדשים מ-Monday (שלב 2, החלטה 18). למנהל בלבד. ──
// פריטים בבורד המכירות שלא מקושרים לפנייה. פנייה לא נפתחת מהם לבד: "צור באפליקציה" פותח את הטופס "פנייה חדשה" מלא מהפריט,
// ובשמירה הפריט מקושר לפנייה. פריט שחסר בו פרט חובה ("ממתין להשלמת פרטים") — משלימים אותו קודם ב-Monday.
import { useState } from "react";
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

function ItemRow({ row, boardId }) {
  const waiting = row.missing.length > 0;
  const matched = row.matchesRecord && row.matchesRecord !== "ambiguous";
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
        <Button asChild size="sm" disabled={waiting || matched}>
          {waiting || matched ? (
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

export function MondayFromItemsCard() {
  const [state, setState] = useState({ loading: false, error: null, data: null });
  const load = async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ loading: false, error: null, data: await mondayUnlinkedItems({ data: { board: BOARD } }) });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: errorText(error) }));
    }
  };
  const { data } = state;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">פריטים חדשים מ-Monday (מכירות)</h2>
        <p className="text-sm text-muted-foreground">
          פריטים בבורד המכירות שלא מקושרים לפנייה. פנייה לא נפתחת מהם לבד: "צור באפליקציה" פותח את הטופס "פנייה חדשה" מלא מהפריט, ובשמירה
          הפריט מקושר לפנייה החדשה, בלי פריט נוסף. פריט שחסר בו טלפון מסומן ב-Monday "{MONDAY_SYNC_STATUS.labels.waiting}", ומשלימים אותו שם.
        </p>
      </header>
      <Button type="button" variant="outline" size="sm" onClick={load} disabled={state.loading}>
        {state.loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
        {data ? "רענון" : "טעינת הרשימה"}
      </Button>
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}
      {data && (
        <>
          <p className="text-sm text-muted-foreground">
            {data.total === 0 ? "אין פריטים לא מקושרים." : `${data.total} פריטים לא מקושרים${data.total > data.items.length ? ` (מוצגים ${data.items.length})` : ""}.`}
            {data.truncated && " הקריאה נעצרה במגבלה, ולכן הרשימה חלקית."}
          </p>
          <ul className="space-y-2">
            {data.items.map((row) => (
              <ItemRow key={row.itemId} row={row} boardId={data.boardId} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
