import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X, Clock, Calendar, MapPin, Users, Wallet, CheckCircle2, Pencil } from "lucide-react";
import { formatDateLong, formatMoney, daysFromToday, relativeLabel } from "@/lib/lecturer-format";

const CONFIRMATION = {
  available: { title: "סימנת שאתה זמין", body: "ניר קיבל את התשובה ויחזור אליך לאישור סופי. תודה!" },
  unavailable: { title: "עדכנת שאינך זמין", body: "תודה שעדכנת — נשמח לשתף אותך בהזדמנויות הבאות." },
  alternative: { title: "הצעת מועד חלופי", body: "ניר יראה את המועד שהצעת ויחזור אליך. תודה!" },
};

const BUTTON = "transition-transform duration-100 active:scale-[0.97]";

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
      className={`rounded-xl border p-5 transition-colors duration-300 ${
        answer ? "border-primary/50 bg-primary/5" : "border-border bg-card shadow-sm"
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
          >
            <div className="flex items-start gap-3">
              <motion.span
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 18 }}
                className="mt-0.5 shrink-0"
              >
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </motion.span>
              <div className="flex-1">
                <div className="text-sm font-semibold text-foreground">{(CONFIRMATION[answer.answer] || CONFIRMATION.available).title}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {request.topic} · {request.org} · {formatDateLong(request.date)}
                </div>
                {answer.answer === "alternative" && (
                  <div className="mt-2 rounded-lg bg-card px-3 py-2 text-xs text-foreground">
                    המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
                    {answer.note ? <div className="mt-1 text-muted-foreground">{answer.note}</div> : null}
                  </div>
                )}
                <p className="mt-2 text-xs text-muted-foreground">{(CONFIRMATION[answer.answer] || CONFIRMATION.available).body}</p>
              </div>
              <button
                onClick={onUndo}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-accent ${BUTTON}`}
              >
                <Pencil className="h-3.5 w-3.5" /> שנה תשובה
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-base font-semibold text-foreground">{request.topic}</div>
                <div className="text-sm text-muted-foreground">{request.org}</div>
              </div>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">{relativeLabel(days)}</span>
            </div>

            <div className="mt-4 grid gap-2.5 rounded-lg bg-muted/40 p-3.5 text-sm sm:grid-cols-2">
              <Detail icon={Calendar} label="תאריך" value={`${formatDateLong(request.date)} · ${request.time}`} />
              <Detail icon={MapPin} label="מיקום" value={request.location} />
              <Detail icon={Users} label="משתתפים" value={`${request.participants} משתתפים`} />
              <Detail icon={Wallet} label="השכר שלך" value={formatMoney(request.fee)} strong />
            </div>

            <p className="mt-3 text-sm text-foreground/80">היי, יש הרצאה שיכולה להתאים לך! נשמח לדעת אם המועד מתאים.</p>

            {!showAlt ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => onRespond({ answer: "available" })}
                  className={`inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${BUTTON}`}
                >
                  <Check className="h-4 w-4" /> אני זמין
                </button>
                <button
                  onClick={() => onRespond({ answer: "unavailable" })}
                  className={`inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent ${BUTTON}`}
                >
                  <X className="h-4 w-4" /> לא זמין
                </button>
                <button
                  onClick={() => setShowAlt(true)}
                  className={`inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent ${BUTTON}`}
                >
                  <Clock className="h-4 w-4" /> אציע מועד אחר
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-border bg-muted/30 p-3.5">
                <p className="mb-2 text-xs font-medium text-muted-foreground">איזה תאריך ושעה מתאימים לך?</p>
                <div className="flex flex-wrap gap-2">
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
                    className={`inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 ${BUTTON}`}
                  >
                    שלח הצעה
                  </button>
                  <button
                    onClick={() => {
                      setShowAlt(false);
                      setError("");
                    }}
                    className={`rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground ${BUTTON}`}
                  >
                    ביטול
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Detail({ icon: Icon, label, value, strong }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className={strong ? "font-semibold text-primary" : "text-foreground"}>{value}</div>
      </div>
    </div>
  );
}

export default AvailabilityRequestCard;