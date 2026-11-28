import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X, Clock, CalendarDays, MapPin, Users, CheckCircle2, Pencil } from "lucide-react";
import { formatDateLong, formatMoney, daysFromToday, relativeLabel } from "@/lib/lecturer-format";

const CONFIRMATION = {
  available: { title: "סימנת שאתה זמין", body: "ניר קיבל את התשובה ויחזור אליך לאישור סופי. תודה!" },
  unavailable: { title: "עדכנת שאינך זמין", body: "תודה שעדכנת — נשמח לשתף אותך בהזדמנויות הבאות." },
  alternative: { title: "הצעת מועד חלופי", body: "ניר יראה את המועד שהצעת ויחזור אליך. תודה!" },
};

const PRESS = "transition-transform duration-100 active:scale-[0.98]";

export function AvailabilityRequestCard({ request, answer, onRespond, onUndo }) {
  const [showAlt, setShowAlt] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const days = daysFromToday(request.date);

  const submitAlt = () => {
    if (!date || !time) {
      setError("נשמח שתבחר תאריך ושעה");
      return;
    }
    setError("");
    onRespond({ answer: "alternative", date, time, note: note.trim() });
  };

  return (
    <motion.div
      layout
      transition={{ layout: { duration: 0.25, ease: "easeOut" } }}
      className={`rounded-2xl border p-6 transition-colors duration-300 ${
        answer ? "border-primary/40 bg-primary/[0.04]" : "border-border bg-card shadow-sm"
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {answer ? (
          <motion.div
            key="answered"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-3"
          >
            <motion.span
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="mt-0.5 shrink-0"
            >
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </motion.span>

            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground">
                {(CONFIRMATION[answer.answer] || CONFIRMATION.available).title}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {request.topic} · {request.org} · {formatDateLong(request.date)}
              </div>

              {answer.answer === "alternative" && (
                <div className="mt-3 rounded-lg bg-card px-3 py-2 text-xs text-foreground ring-1 ring-inset ring-border">
                  המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
                  {answer.note ? <div className="mt-1 text-muted-foreground">{answer.note}</div> : null}
                </div>
              )}

              <p className="mt-2 text-xs text-muted-foreground">{(CONFIRMATION[answer.answer] || CONFIRMATION.available).body}</p>

              <button
                onClick={onUndo}
                className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline ${PRESS}`}
              >
                <Pencil className="h-3.5 w-3.5" /> שנה תשובה
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold leading-snug text-foreground">{request.topic}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{request.org}</p>
              </div>
              <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                {relativeLabel(days)}
              </span>
            </div>

            <p className="mt-3 text-sm text-foreground/70">היי, יש הרצאה שיכולה להתאים לך! נשמח לדעת אם המועד מתאים.</p>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0" /> {formatDateLong(request.date)} · {request.time}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" /> {request.location}
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0" /> {request.participants} משתתפים
              </span>
            </div>

            <div className="mt-6 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] text-muted-foreground">השכר שלך</div>
                  <div className="mt-1 text-base font-semibold text-primary">{formatMoney(request.fee)}</div>
                </div>

                {!showAlt && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onRespond({ answer: "available" })}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${PRESS}`}
                    >
                      <Check className="h-4 w-4" /> אני זמין
                    </button>
                    <button
                      onClick={() => onRespond({ answer: "unavailable" })}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent ${PRESS}`}
                    >
                      <X className="h-4 w-4" /> לא זמין
                    </button>
                    <button
                      onClick={() => setShowAlt(true)}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-accent hover:text-foreground ${PRESS}`}
                    >
                      <Clock className="h-4 w-4" /> מועד אחר
                    </button>
                  </div>
                )}
              </div>

              {showAlt && (
                <div className="mt-4 rounded-xl bg-muted/50 p-4">
                  <p className="text-xs font-medium text-foreground">איזה מועד מתאים לך?</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="רוצה להוסיף משהו? (לא חובה)"
                    className="mt-2 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  {error && <p className="mt-2 text-xs font-medium text-destructive">{error}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={submitAlt}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 ${PRESS}`}
                    >
                      שלח הצעה
                    </button>
                    <button
                      onClick={() => {
                        setShowAlt(false);
                        setError("");
                      }}
                      className={`rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground ${PRESS}`}
                    >
                      ביטול
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default AvailabilityRequestCard;