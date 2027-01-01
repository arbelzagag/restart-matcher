import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { deleteFeedbackDuplicatesFn, findFeedbackDuplicatesFn } from "@/lib/monday-fns";
import { FEEDBACK_BOARD_URL } from "@/lib/monday/boards";

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

// ניקוי כפילויות בבורד המשובים במאנדי: מציג לכל משוב את השורה שנשארת ואת השורות למחיקה, ומוחק רק מה שסומן.
// רק שורות שהמערכת יצרה מוצעות למחיקה — לא שורות מהטופס של מאנדי.
export default function FeedbackDuplicatesButton() {
  const find = useServerFn(findFeedbackDuplicatesFn);
  const remove = useServerFn(deleteFeedbackDuplicatesFn);
  const [groups, setGroups] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [busy, setBusy] = useState("");

  const open = async () => {
    setBusy("find");
    try {
      const r = await find();
      setGroups(r.groups);
      setPicked(new Set(r.groups.flatMap((g) => g.remove.map((x) => x.id))));
    } catch (error) {
      toast.error("לא הצלחנו לבדוק את בורד המשובים", { description: error?.message || "נסו שוב בעוד רגע" });
    } finally {
      setBusy("");
    }
  };

  const toggle = (id) => setPicked((cur) => {
    const next = new Set(cur);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const run = async () => {
    setBusy("delete");
    try {
      const r = await remove({ data: { itemIds: [...picked] } });
      if (r.failed.length) toast.warning(`נמחקו ${r.deleted.length} שורות, ${r.failed.length} לא נמחקו`, { description: r.failed[0].message });
      else toast.success(`נמחקו ${r.deleted.length} שורות כפולות מבורד המשובים`);
      setGroups(null);
    } catch (error) {
      toast.error("המחיקה נכשלה", { description: error?.message || "נסו שוב בעוד רגע" });
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <button type="button" onClick={open} disabled={!!busy} className="btn-ghost h-9 shrink-0 rounded-lg px-2.5 text-[13px]">
        {busy === "find" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} כפילויות במשובים
      </button>
      <Dialog open={!!groups} onOpenChange={(o) => !o && !busy && setGroups(null)}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader className="pr-8">
            <DialogTitle className="flex items-center gap-2"><Copy className="h-5 w-5 text-primary" /> כפילויות בבורד המשובים</DialogTitle>
            <DialogDescription>
              רק שורות שהמערכת יצרה מוצעות למחיקה. שורות מהטופס של מאנדי, או שורות שמישהו כתב עליהן עדכון, לא נמחקות. לכל משוב נשארת השורה המלאה ביותר.
            </DialogDescription>
          </DialogHeader>
          {groups?.length ? (
            <ul className="max-h-[50vh] space-y-3 overflow-y-auto">
              {groups.map((g) => (
                <li key={g.keep.id} className="rounded-lg border p-3 text-[13.5px]">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {g.keep.name} <span className="font-normal text-muted-foreground">· {fmt(g.keep.date)}</span>
                    {!g.sure && <span className="rounded bg-amber-100 px-1.5 text-[12px] font-normal text-amber-900">לפי שם ותאריך — כדאי לבדוק</span>}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    נשארת: <a href={g.keep.url} target="_blank" rel="noreferrer" className="underline">השורה המלאה ({g.keep.filled} עמודות מלאות)</a>
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {g.remove.map((r) => (
                      <li key={r.id}>
                        <label className="flex cursor-pointer items-center gap-2">
                          <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} className="h-4 w-4" />
                          <span>למחוק שורה עם {r.filled} עמודות מלאות</span>
                          <a href={r.url} target="_blank" rel="noreferrer" className="text-muted-foreground" aria-label="פתיחה במאנדי"><ExternalLink className="h-3.5 w-3.5" /></a>
                        </label>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-accent/50 px-3 py-2 text-[14px]">אין כפילויות בבורד המשובים.</p>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <a href={FEEDBACK_BOARD_URL} target="_blank" rel="noreferrer" className="btn-ghost h-9 rounded-lg px-2.5 text-[13px]">
              <ExternalLink className="h-4 w-4" /> פתיחת הבורד
            </a>
            {groups?.length > 0 && (
              <button type="button" onClick={run} disabled={!!busy || !picked.size} className="btn-primary h-9 rounded-lg px-4 text-[13.5px]">
                {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} למחוק {picked.size} שורות
              </button>
            )}
          </DialogFooter>
          {groups?.length > 0 && <p className="text-[12px] text-muted-foreground">שורה שנמחקה עוברת לסל המחזור של מאנדי, ואפשר לשחזר אותה משם.</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
