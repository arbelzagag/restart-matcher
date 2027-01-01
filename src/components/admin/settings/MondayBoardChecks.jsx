// ── מה סנכרון מלא ישנה עכשיו בכל בורד, ומה לא יכול לעבור ולמה (checkMondayBoard, קריאה בלבד). ──
// משמש פעמיים: לפני הפעלה מחדש אחרי השבתה, ובבדיקה יזומה של כל הבורדים במסך "מצב ובעיות".
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, CircleAlert, CircleCheck, Loader2, PauseCircle } from "lucide-react";
import { checkMondayBoard } from "@/lib/monday-status-fns";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { holdText } from "@/lib/monday/sync/hold-text";
import { errorText } from "@/lib/monday/ui-errors";

const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const shown = (v) => v || "ריק";

// הבדיקות, בורד אחרי בורד. results: { בורד: { data } או { error } }; current: הבורד שנבדק עכשיו.
export function useBoardChecks() {
  const [state, setState] = useState({ current: null, results: {} });
  const run = useRef(0);
  useEffect(() => () => void (run.current += 1), []);
  const start = useCallback(async (boards) => {
    const id = (run.current += 1);
    const results = {};
    for (const board of boards) {
      setState({ current: board, results: { ...results } });
      try {
        results[board] = { data: await checkMondayBoard({ data: { board } }) };
      } catch (error) {
        results[board] = { error: errorText(error) };
      }
      // הבדיקה הוחלפה בחדשה, או שהמסך נסגר.
      if (run.current !== id) return;
    }
    setState({ current: null, results });
  }, []);
  return { ...state, start, busy: Boolean(state.current) };
}

export const checkIsEmpty = (d) => !d.rowsTotal && !d.createsTotal && !d.heldTotal && !d.lost.length;

function summaryOf(d) {
  const parts = [];
  if (d.toMonday) parts.push(count(d.toMonday, "פריט אחד יתעדכן ב-Monday", "פריטים יתעדכנו ב-Monday"));
  if (d.toBase44) parts.push(count(d.toBase44, "רשומה אחת תתעדכן ב-Base44", "רשומות יתעדכנו ב-Base44"));
  if (d.createsTotal) parts.push(count(d.createsTotal, "פריט חדש ייווצר ב-Monday", "פריטים חדשים ייווצרו ב-Monday"));
  if (d.heldTotal) parts.push(count(d.heldTotal, "שדה אחד לא יכול לעבור", "שדות לא יכולים לעבור"));
  if (d.lost.length) parts.push(count(d.lost.length, "רשומה אחת שהפריט שלה נמחק", "רשומות שהפריט שלהן נמחק"));
  return parts.join(" · ");
}

// כיוון, שדה, הערך שיוחלף והערך החדש.
function Change({ to, f }) {
  const [from, next] = to === "Monday" ? [f.monday, f.base44] : [f.base44, f.monday];
  return (
    <li className="flex flex-wrap items-center gap-x-1.5">
      <span className={to === "Monday" ? "rounded bg-emerald-100 px-1.5 text-emerald-800" : "rounded bg-sky-100 px-1.5 text-sky-800"}>ל-{to}</span>
      <span className="text-muted-foreground">{f.label}:</span>
      <bdi className="text-muted-foreground line-through decoration-1">{shown(from)}</bdi>
      <ArrowLeft className="size-3 text-muted-foreground" aria-label="יוחלף ב" />
      <bdi className="font-medium">{shown(next)}</bdi>
      {f.message && <span className="text-amber-800">({f.message})</span>}
    </li>
  );
}

function Details({ d }) {
  return (
    <ul className="mt-2 space-y-2 border-t border-border pt-2 text-[13px]">
      {d.rows.map((r) => (
        <li key={r.itemId}>
          <a href={mondayItemUrl(d.boardId, r.itemId)} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline"><bdi>{r.name}</bdi></a>
          <ul className="space-y-0.5">
            {r.push.map((f) => <Change key={`p-${f.label}`} to="Monday" f={f} />)}
            {r.pull.map((f) => <Change key={`l-${f.label}`} to="Base44" f={f} />)}
          </ul>
        </li>
      ))}
      {d.rowsTotal > d.rows.length && <li className="text-muted-foreground">ועוד {d.rowsTotal - d.rows.length} פריטים.</li>}
      {d.creates.length > 0 && (
        <li>
          <span className="font-semibold">פריטים חדשים ב-Monday: </span>
          {d.creates.map((c) => c.name || "(בלי שם)").join(", ")}
          {d.createsTotal > d.creates.length && ` ועוד ${d.createsTotal - d.creates.length}`}
        </li>
      )}
      {d.held.map((h) => (
        <li key={`${h.itemId}-${h.label}`} className="flex items-start gap-1.5 text-amber-800">
          <PauseCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            <a href={mondayItemUrl(d.boardId, h.itemId)} target="_blank" rel="noreferrer" className="font-semibold hover:underline"><bdi>{h.name}</bdi></a>
            {`, ${h.label}: ${holdText(h.reason)}${h.message ? ` (${h.message})` : ""}`}
          </span>
        </li>
      ))}
      {d.lost.length > 0 && (
        <li className="text-muted-foreground">
          הפריט ב-Monday נמחק או נותק, ולא ייווצר מחדש: {d.lost.map((x) => x.name || "(בלי שם)").join(", ")}
        </li>
      )}
    </ul>
  );
}

function BoardRow({ name, result, checking }) {
  const d = result?.data;
  const icon = checking ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden /> : result?.error || d?.truncated ? <CircleAlert className="size-4 text-destructive" aria-hidden /> : d ? <CircleCheck className="size-4 text-signal-ok" aria-hidden /> : <span className="size-4" />;
  const text = checking ? "בבדיקה…" : result?.error ? result.error : d?.truncated ? "הקריאה מ-Monday נעצרה במגבלה, ולכן הבדיקה חלקית" : d ? (checkIsEmpty(d) ? "הכול תואם" : summaryOf(d)) : "ממתין";
  const head = (
    <span className="flex min-w-0 flex-1 items-start gap-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="text-[14.5px] font-semibold text-foreground">{name}</span>
        <span className={`block text-[13px] ${result?.error ? "text-destructive" : "text-muted-foreground"}`}>{text}</span>
      </span>
    </span>
  );
  if (!d || checkIsEmpty(d)) return <li className="flex py-2.5">{head}</li>;
  return (
    <li className="py-2.5">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start gap-2">
          {head}
          <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <Details d={d} />
      </details>
    </li>
  );
}

// boards: [{ key, name }].
export function BoardChecks({ boards, checks }) {
  return (
    <ul className="divide-y divide-border">
      {boards.map((b) => <BoardRow key={b.key} name={b.name} result={checks.results[b.key]} checking={checks.current === b.key} />)}
    </ul>
  );
}
