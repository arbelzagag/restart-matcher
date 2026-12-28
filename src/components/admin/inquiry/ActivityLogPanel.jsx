import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowLeftRight, Loader2, Pencil, Plus, RotateCcw, Send, MessageCircle, Undo2, X } from "lucide-react";
import { adminInquiryLog } from "@/lib/inquiry-log-fns";
import { STAGES } from "@/lib/stages";

const ICON = { created: Plus, stage: ArrowLeftRight, field: Pencil, request: Send, answer: MessageCircle };
const QUIET = "bg-muted text-muted-foreground";
const numOf = (label) => STAGES.find((s) => s.label === label)?.num;

// מעבר שלב בולט מיד ביומן: קדימה — ירוק, חזרה לשלב קודם — ענבר, סגירה — אפור כהה, פתיחה מחדש — כחול.
// הצבע לא לבד: גם האייקון והמילה הראשונה (״עברה״ / ״חזרה״) שונים. שם שלב ישן שלא מוכר — מודגש בלי כיוון.
function look(e) {
  const plain = { Icon: ICON[e.kind] || Pencil, tone: QUIET, text: e.text };
  if (e.kind !== "stage") return plain;
  if (e.text === "הפנייה נסגרה") return { Icon: X, tone: "bg-foreground/75 text-background", text: e.text, strong: true };
  if (e.text.startsWith("הפנייה נפתחה מחדש")) return { Icon: RotateCcw, tone: "bg-signal-alt text-background", text: e.text, strong: true };
  const [, from, to] = e.text.match(/^עברה מ«(.+)» ל«(.+)»$/) || [];
  if (!to) return plain;
  const a = numOf(from);
  const b = numOf(to);
  if (!a || !b) return { ...plain, strong: true };
  if (b < a) return { Icon: Undo2, tone: "bg-signal-pending text-background", text: `חזרה מ«${from}» ל«${to}»`, strong: true };
  return { Icon: ArrowLeft, tone: "bg-signal-ok text-background", text: e.text, strong: true };
}
const dayOf = (at) => String(at).slice(0, 10).split("-").reverse().join("/");
const timeOf = (at) => String(at).slice(11, 16);

// יומן הפעילות של הפנייה — לוח צד משמאל, באותו סגנון של תשובות הטופס. מקובץ לפי ימים, מהחדש לישן.
export default function ActivityLogPanel({ opportunityId, open, onOpenChange }) {
  const load = useServerFn(adminInquiryLog);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!open) return;
    setError(false);
    load({ data: { opportunityId } }).then(setData).catch(() => setError(true));
  }, [open, opportunityId]); // eslint-disable-line react-hooks/exhaustive-deps

  const days = [];
  for (const e of data?.events || []) {
    const d = dayOf(e.at);
    if (days.at(-1)?.day !== d) days.push({ day: d, items: [] });
    days.at(-1).items.push(e);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content dir="rtl" className="fixed inset-y-0 left-0 z-50 flex w-full max-w-[420px] flex-col border-r border-border bg-card shadow-xl duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left">
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-[16px] font-bold text-foreground">יומן פעילות</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12.5px] text-muted-foreground">כל מה שהשתנה בפנייה, מי ומתי</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="סגירה">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-5">
            {error && <p className="pt-5 text-[13px] text-destructive">לא הצלחנו לטעון את היומן. נסו שוב בעוד רגע</p>}
            {!data && !error && <p className="flex items-center gap-2 pt-5 text-[13px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> טוען…</p>}
            {data && !days.length && <p className="pt-5 text-[13px] text-muted-foreground">עוד אין פעילות רשומה</p>}
            {days.map((g) => (
              <section key={g.day}>
                <h3 className="pb-1.5 pt-4 text-[12px] font-semibold text-muted-foreground"><span dir="ltr" className="tabular-nums">{g.day}</span></h3>
                <ol className="space-y-1">
                  {g.items.map((e) => {
                    const { Icon, tone, text, strong } = look(e);
                    return (
                      <li key={e.key} className="flex items-start gap-2.5 py-1.5">
                        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="h-3 w-3" aria-hidden="true" /></span>
                        <div className="min-w-0">
                          <p className={`text-[13.5px] text-foreground ${strong ? "font-semibold" : ""}`}>{text}</p>
                          <p className="text-[12px] text-muted-foreground">{e.who ? `${e.who} · ` : ""}<span dir="ltr" className="tabular-nums">{timeOf(e.at)}</span></p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
