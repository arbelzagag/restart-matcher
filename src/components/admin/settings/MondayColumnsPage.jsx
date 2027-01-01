import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, History, Loader2, Lock, TriangleAlert } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import MondayPageHeader from "@/components/admin/settings/MondayPageHeader";
import { saveMondayColumn } from "@/lib/monday-columns-fns";
import { errorText } from "@/lib/monday/ui-errors";

// מסך ״סנכרון עם Monday״: אילו עמודות אפשר לערוך גם ב-Monday. ברירת המחדל: אף אחת — Base44 קובע.
// כל מתג נשמר מיד. בזמן שמירה כל המתגים נעולים, כדי ששתי שמירות לא יתערבבו.
const when = (at) => (at ? new Date(at).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jerusalem" }) : "");
const stateText = (e) => (!e.open ? "נחסמה לעריכה" : e.clear ? "פתוחה לעריכה, כולל מחיקה" : "פתוחה לעריכה, בלי מחיקה");

// המזהה ב-Monday, בקטן ליד השם. לחיצה בוחרת אותו להעתקה.
function MondayId({ value, title }) {
  if (!value) return null;
  return <bdi dir="ltr" title={title} className="select-all break-all text-[11.5px] font-normal tabular-nums text-muted-foreground">{value}</bdi>;
}

function LockedRow({ column }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-medium text-foreground">{column.label}</span>
          <MondayId value={column.col} title="מזהה העמודה ב-Monday" />
        </p>
        <p className="text-[13px] text-muted-foreground">
          {column.createOnly ? "נעולה: נכתבת רק כשנוצר פריט חדש ב-Monday" : "נעולה: עריכה ב-Monday מוחזרת לערך של Base44"}
        </p>
      </div>
      <span className="flex w-9 shrink-0 justify-center">
        <Lock className="size-4 text-muted-foreground" role="img" aria-label="נעולה" />
      </span>
    </li>
  );
}

function ColumnRow({ board, column, busy, saving, onSave }) {
  const id = `${board.key}-${column.field}`;
  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <label htmlFor={id} className="text-[15px] font-medium text-foreground">{column.label}</label>
            <MondayId value={column.col} title="מזהה העמודה ב-Monday" />
          </p>
          <p className="text-[13px] text-muted-foreground">
            {column.open ? "פתוחה: עריכה ב-Monday עוברת ל-Base44" : "חסומה: עריכה ב-Monday מוחזרת לערך של Base44"}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-2">
          {saving && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="שומר" />}
          <Switch id={id} checked={column.open} disabled={busy} onCheckedChange={(open) => onSave(board, column, { open, clear: false })} />
        </span>
      </div>
      {column.open && (
        <label className="flex w-fit cursor-pointer items-center gap-2 text-[13.5px] text-foreground">
          <Checkbox checked={column.clear} disabled={busy} onCheckedChange={(v) => onSave(board, column, { open: true, clear: v === true })} />
          לאפשר גם מחיקה מ-Monday
        </label>
      )}
    </li>
  );
}

function BoardSection({ board, savingId, onSave }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-[18px] font-bold text-foreground">{board.name}</h2>
        <MondayId value={board.id} title="מזהה הבורד ב-Monday" />
      </div>
      {board.columns.length > 0 ? (
        <ul className="divide-y divide-border">
          {board.columns.map((c) => (
            <ColumnRow key={c.field} board={board} column={c} busy={Boolean(savingId)} saving={savingId === `${board.key}.${c.field}`} onSave={onSave} />
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[13.5px] text-muted-foreground">אין בבורד הזה עמודות שאפשר לפתוח.</p>
      )}
      <details className="group mt-2">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 text-[13.5px] text-muted-foreground">
          <Lock className="size-3.5" aria-hidden />
          {board.locked.length} עמודות נעולות
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="mt-1 divide-y divide-border">
          {board.locked.map((c) => <LockedRow key={c.field} column={c} />)}
        </ul>
      </details>
    </section>
  );
}

export default function MondayColumnsPage({ initial }) {
  const [data, setData] = useState(initial);
  const [savingId, setSavingId] = useState(null);

  async function save(board, column, next) {
    setSavingId(`${board.key}.${column.field}`);
    try {
      const res = await saveMondayColumn({ data: { board: board.key, field: column.field, ...next } });
      if (!res.ok) return toast.error(res.error);
      setData(res);
      toast.success(`${board.name}, ${column.label}: ${stateText(next)}`);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-8">
      <MondayPageHeader active="columns">
        Base44 קובע בכל העמודות. כאן אפשר לפתוח עמודות מסוימות גם לעריכה ב-Monday. אם אותו שדה השתנה בשני הצדדים, Base44 קובע.
      </MondayPageHeader>
      {!data.ok ? (
        <p className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-[14px] text-destructive">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          ההגדרות לא נקראו. כדאי לרענן את העמוד. ({data.error})
        </p>
      ) : (
        <>
          {savingId && <p role="status" className="text-[13.5px] text-muted-foreground">שומר. פתיחה של עמודה יכולה לקחת כמה שניות.</p>}
          {data.boards.map((b) => <BoardSection key={b.key} board={b} savingId={savingId} onSave={save} />)}
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[18px] font-bold text-foreground">
              <History className="size-4" aria-hidden />
              שינויים אחרונים
            </h2>
            {data.log.length ? (
              <ul className="mt-2 space-y-1.5 text-[13.5px]">
                {data.log.map((e) => (
                  <li key={`${e.at}-${e.board}-${e.label}`} className="flex flex-wrap gap-x-2">
                    <span className="text-muted-foreground">{when(e.at)}</span>
                    <bdi className="font-medium">{e.name || "לא ידוע"}</bdi>
                    <span>{e.board}, {e.label}: {stateText(e)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[13.5px] text-muted-foreground">עוד לא נעשו שינויים. כל העמודות חסומות.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
