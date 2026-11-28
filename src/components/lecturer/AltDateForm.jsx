import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";

const FIELD =
  "h-[52px] w-full rounded-xl border-[1.5px] bg-card px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// טופס הצעת מועד חלופי — נפתח בתוך כרטיס הפנייה.
export function AltDateForm({ onSubmit, onCancel }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!date || !time) {
      setError("נשמח שתבחר תאריך ושעה");
      return;
    }
    setError("");
    onSubmit({ answer: "alternative", date, time, note: note.trim() });
  };

  const border = (v) => (error && !v ? "border-destructive" : "border-input");

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="overflow-hidden"
    >
      <div className="mt-6 rounded-2xl bg-accent/60 p-5 md:mt-8 md:p-6">
        <p className="text-lg font-medium text-foreground">מתי כן מתאים לך?</p>
        <div className="mt-4 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-muted-foreground">תאריך</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${FIELD} ${border(date)}`} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-muted-foreground">שעה</span>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`${FIELD} ${border(time)}`} />
          </label>
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-sm text-muted-foreground">הערה (לא חובה)</span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="רוצה להוסיף משהו?"
            className="w-full resize-none rounded-xl border-[1.5px] border-input bg-card px-3 py-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
        </label>
        {error && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <button
            onClick={submit}
            className="h-12 rounded-xl bg-primary px-7 text-base font-medium text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98]"
          >
            שלח הצעה
          </button>
          <button onClick={onCancel} className="h-12 rounded-xl px-4 text-base text-muted-foreground transition hover:text-foreground">
            ביטול
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default AltDateForm;