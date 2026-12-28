import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { toast } from "sonner";
import { getDeclineReasons, setMyDeclineReason } from "@/lib/server-fns";
import { OTHER } from "@/lib/answer-reasons";

// אחרי ״המועד לא מתאים לי״: שורה אחת ״מה הסיבה?״ עם כפתורים קטנים. לא חובה — התשובה כבר נשמרה.
// request = { id, title } של הבקשה שנענתה, או null.
export default function DeclineReasonPrompt({ request, onDone }) {
  const [reasons, setReasons] = useState([]);
  const [other, setOther] = useState(false);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let live = true;
    getDeclineReasons().then((list) => live && setReasons(list || [])).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => { setOther(false); setNote(""); }, [request?.id]);

  const send = async (reason) => {
    if (reason === OTHER && !other) return setOther(true);
    setSending(true);
    const res = await setMyDeclineReason({ data: { id: request.id, reason, ...(reason === OTHER && note.trim() ? { note: note.trim() } : {}) } }).catch(() => null);
    setSending(false);
    if (res?.ok) toast.success("תודה! זה עוזר לנו להציע לך הרצאות שמתאימות יותר");
    else toast.error("הסיבה לא נשמרה", { description: "התשובה עצמה נשמרה. אפשר להמשיך כרגיל." });
    onDone();
  };

  return (
    <AnimatePresence>
      {request && reasons.length > 0 && (
        <motion.div
          key={request.id}
          role="dialog"
          aria-label="מה הסיבה?"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed inset-x-3 bottom-4 z-40 mx-auto max-w-[620px] rounded-[16px] border border-[#d5e2e4] bg-white px-5 py-4 shadow-[0_12px_36px_rgba(37,56,61,0.18)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[16px] font-bold text-[#25383d]">תודה על העדכון. מה הסיבה?</p>
              <p className="text-[13px] text-[#5d7378]">לא חובה{request.title ? ` · ${request.title}` : ""}</p>
            </div>
            <button type="button" onClick={onDone} aria-label="דילוג" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5d7378] hover:bg-[#EEF4F4]">
              <X className="h-4 w-4" />
            </button>
          </div>
          {other ? (
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(OTHER); }}>
              <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="אפשר לכתוב במילה או שתיים" aria-label="הסיבה" className="h-11 min-w-0 flex-1 rounded-[10px] border border-[#d5e2e4] px-3 text-[15px]" />
              <button type="submit" disabled={sending} className="h-11 rounded-[10px] bg-[#00808f] px-4 text-[15px] font-semibold text-white disabled:opacity-50">שליחה</button>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {reasons.map((r) => (
                <button key={r.key} type="button" disabled={sending} onClick={() => send(r.key)} className="min-h-10 rounded-full border border-[#d5e2e4] bg-[#f7fafa] px-4 text-[14px] font-semibold text-[#25383d] transition-colors hover:border-[#00ACC1] hover:bg-[#e0f4f7] disabled:opacity-50">
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
