// ── "סנכרון עם Monday" בראש מסך. למנהל בלבד. זמני: יוחלף בריצה מתוזמנת וב-webhook. ──
// boards: מסך רשימה — כל בורד בקריאה נפרדת לשרת (בורד שלם בשני הכיוונים, ויצירת פריטים חסרים).
// record: עמוד רשומה — רק הרשומה הזו. ליד הכפתור: כמה רשומות לא סונכרנו בשמירה (שגיאות פתוחות).
// בעמוד הפנייה (28.12) הכפתור עבר לתפריט שלוש הנקודות ול"דורש תשומת לב" (useMondayRecordSync), עם אותן שורות תוצאה.
import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CircleCheck, Clock, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mondaySyncErrors, syncBoardWithMonday, syncRecordWithMonday } from "@/lib/monday-auto-fns";
import { SYNC_RECORD_BOARDS as RECORD_BOARDS } from "@/lib/monday/sync/config";
import { holdText } from "@/lib/monday/sync/hold-text";
import { errorText } from "@/lib/monday/ui-errors";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";

const BOARD_NAMES = MONDAY_BOARD_NAMES;
const STATUS = {
  synced: "עודכן",
  created: "נוצר פריט",
  unchanged: "אין שינוי",
  not_on_board: "לא שייך לבורד",
  not_created: "אין פריט",
  failed: "נכשל",
  not_attempted: "לא הספיק",
};

function boardLine(r) {
  if (r.changed) return `${BOARD_NAMES[r.board]}: הנתונים השתנו בזמן הקריאה — לחצו שוב`;
  const parts = [];
  if (r.toMonday) parts.push(`${r.toMonday} שדות ל-Monday`);
  if (r.toBase44) parts.push(`${r.toBase44} שדות ל-Base44`);
  if (r.created) parts.push(`${r.created} פריטים חדשים`);
  if (r.createsWaiting) parts.push(`עוד ${r.createsWaiting} פריטים ממתינים ליצירה — ייווצרו בלחיצות הבאות`);
  if (r.notAttempted) parts.push(`${r.notAttempted} לא הספיקו — לחצו שוב`);
  if (r.failed.length) parts.push(`${r.failed.length} נכשלו (${r.failed[0].name || ""}: ${r.failed[0].error})`);
  if (r.createError) parts.push(`יצירת פריטים: ${r.createError}`);
  if (r.lostItems) parts.push(`${r.lostItems} רשומות שהפריט שלהן כבר לא מקושר ב-Monday (לא נוצרו מחדש)`);
  // שדות שלא עברו לאף צד: כמה, והראשון עם הסיבה (סיבה חריגה קודם).
  if (r.held?.count) {
    const h = r.held.sample[0];
    parts.push(`${r.held.count === 1 ? "שדה אחד מוחזק" : `${r.held.count} שדות מוחזקים`} (למשל ${h.name} — ${h.label}: ${holdText(h.reason)}${h.message ? `, ${h.message}` : ""})`);
  }
  return `${BOARD_NAMES[r.board]}: ${parts.length ? parts.join(", ") : "הכול מסונכרן"}`;
}

// הריצה המתוזמנת האחרונה: לפני כמה דקות, ואם נכשלה — הסיבה.
function tickLine(tick) {
  if (!tick?.startedAt) return null;
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(tick.startedAt)) / 60000));
  const when = minutes < 1 ? "עכשיו" : minutes === 1 ? "לפני דקה" : `לפני ${minutes} דקות`;
  if (tick.error) return { warn: true, text: `ריצה מתוזמנת (${when}): ${tick.error}` };
  return { warn: false, text: `ריצה מתוזמנת אחרונה: ${when}` };
}

export function recordLine(b) {
  const moved = [
    b.pushed.length && `${b.pushed.length} ל-Monday`,
    b.pulled.length && `${b.pulled.length} ל-Base44`,
    b.held && `${b.held} מוחזקים: ${(b.heldReasons || []).map(holdText).join("; ")}`,
  ]
    .filter(Boolean)
    .join(", ");
  const name = `${BOARD_NAMES[b.board]}${b.records > 1 ? ` (${b.records})` : ""}`;
  // כמה רשומות: כמה בכל סטטוס (למשל "נוצר פריט: 2, עודכן: 1").
  const status = b.statusCounts ? Object.entries(b.statusCounts).map(([s, n]) => `${STATUS[s] || s}: ${n}`).join(", ") : STATUS[b.status] || b.status;
  return `${name}: ${status}${moved ? ` (${moved})` : ""}${b.error ? ` — ${b.error}` : ""}`;
}

// מה שנמשך ל-Base44 והועבר לבורדים האחרים.
export function propagationLine(p) {
  if (!p) return null;
  if (p.errors?.length) return `העברה לבורדים האחרים נכשלה: ${p.errors[0]}`;
  if (p.skipped) return `${p.skipped} שינויים יעברו לבורדים האחרים בסנכרון הבא של כל בורד`;
  if (p.propagated) return `עודכנו בעקבות זה עוד ${p.propagated} פריטים בבורדים אחרים`;
  return null;
}

export function MondaySyncBar({ boards = null, record = null }) {
  const keys = boards || (record ? RECORD_BOARDS[record.entity] : []) || [];
  const qc = useQueryClient();
  const [busy, setBusy] = useState(null);
  const [lines, setLines] = useState([]);
  const [failed, setFailed] = useState(false);
  const [errors, setErrors] = useState(null);
  const [open, setOpen] = useState(false);

  const loadErrors = useCallback(async () => {
    if (!keys.length) return;
    try {
      setErrors(await mondaySyncErrors({ data: { boards: keys } }));
    } catch {
      setErrors(null);
    }
  }, [keys.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadErrors();
  }, [loadErrors]);

  const run = async () => {
    setLines([]);
    setFailed(false);
    const origin = window.location.origin;
    const out = [];
    try {
      if (record) {
        setBusy(BOARD_NAMES[keys[0]]);
        const res = await syncRecordWithMonday({ data: { entity: record.entity, id: String(record.id), origin } });
        out.push(...res.boards.map(recordLine));
        const p = propagationLine(res.propagation);
        if (p) out.push(p);
        if (res.boards.some((b) => b.status === "failed") || res.propagation?.errors?.length) setFailed(true);
      } else {
        // בורד אחד בכל קריאה, כדי שכל קריאה תסתיים בזמן.
        for (const key of keys) {
          setBusy(BOARD_NAMES[key]);
          const res = await syncBoardWithMonday({ data: { board: key, origin } });
          out.push(boardLine(res));
          const p = propagationLine(res.propagation);
          if (p) out.push(`${BOARD_NAMES[key]}: ${p}`);
          if (res.failed.length || res.createError || res.propagation?.errors?.length) setFailed(true);
          setLines([...out]);
        }
      }
    } catch (error) {
      out.push(errorText(error, { write: true }));
      setFailed(true);
    } finally {
      setBusy(null);
      setLines(out);
      qc.invalidateQueries();
      loadErrors();
    }
  };

  if (!keys.length) return null;
  const openCount = errors ? keys.reduce((n, k) => n + (errors[k]?.count || 0), 0) : 0;
  const tick = tickLine(errors?._tick);
  return (
    <div className="flex flex-col gap-1 px-4 pt-3 sm:px-6" dir="rtl">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={run} disabled={Boolean(busy)} className="gap-1.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {busy ? `מסנכרן ${busy}…` : "סנכרון עם Monday"}
        </Button>
        {openCount > 0 && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-1 text-xs text-amber-800 hover:underline">
            <AlertTriangle className="h-3.5 w-3.5" />
            {openCount === 1 ? "רשומה אחת לא סונכרנה" : `${openCount} רשומות לא סונכרנו`}
          </button>
        )}
        {lines.length > 0 && !busy && !failed && <CircleCheck className="h-4 w-4 text-emerald-600" aria-hidden />}
        {tick && (
          <span className={`inline-flex items-center gap-1 text-xs ${tick.warn ? "text-amber-800" : "text-muted-foreground"}`}>
            <Clock className="h-3.5 w-3.5" />
            {tick.text}
          </span>
        )}
      </div>
      {lines.length > 0 && (
        <ul className={`text-xs ${failed ? "text-red-700" : "text-muted-foreground"}`}>
          {lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {open && openCount > 0 && (
        <ul className="text-xs text-amber-900">
          {keys.flatMap((k) =>
            (errors?.[k]?.recent || []).map((e) => (
              <li key={`${k}:${e.recordId}`}>
                {BOARD_NAMES[k]} · {e.recordId}: {e.error}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
