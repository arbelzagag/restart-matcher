import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import AutoTextarea from "@/components/AutoTextarea";
import { slotError, todayIL, LECTURE_MIN_TIME, LECTURE_MAX_TIME } from "@/lib/schedule-rules";

const FIELD =
  "h-11 w-full rounded-[10px] border border-[#c7d8db] bg-white px-3 text-[15px] text-[#25383D] outline-none transition-[border,box-shadow] duration-200 focus:border-[#00ACC1] focus:ring-2 focus:ring-[#00ACC1]/30";

// טופס הצעת מועד חלופי — נפתח בתוך כרטיס הפנייה.
// open — בקשה עם מועד פתוח: ״מתי נוח לך?״, מועד אחד מועדף ושדה חופשי למועדים נוספים.
export function AltDateForm({ onSubmit, onCancel, open = false }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!date || !time) {
      setError("נשמח שתבחר תאריך ושעה");
      return;
    }
    // לא תאריך שעבר, ושעה בין 08:00 ל-23:00.
    const slot = slotError(date, time);
    if (slot) {
      setError(slot);
      return;
    }
    setError("");
    onSubmit({ answer: "alternative", date, time, note: note.trim() });
  };

  const border = (v) => (error && !v ? "border-destructive" : "border-[#c7d8db]");

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="overflow-hidden"
    >
      <div className="rounded-[14px] border border-[#d5e2e4] bg-[#EEF4F4] p-5 md:p-6">
        <p className="text-[17px] font-semibold text-[#25383D]">{open ? "מתי נוח לך?" : "מתי כן מתאים לך?"}</p>
        {open && <p className="mt-1 text-[14px] text-[#5d7378]">מועד מועדף, ואם יש — עוד מועדים שנוחים לך בהערה</p>}
        <div className="mt-4 grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-[13px] text-[#5d7378]">תאריך</span>
            <input type="date" min={todayIL()} value={date} onChange={(e) => setDate(e.target.value)} className={`${FIELD} ${border(date)}`} />
          </label>
          <label className="block">
            <span className="mb-2 block text-[13px] text-[#5d7378]">שעה</span>
            <input type="time" min={LECTURE_MIN_TIME} max={LECTURE_MAX_TIME} value={time} onChange={(e) => setTime(e.target.value)} className={`${FIELD} ${border(time)}`} />
          </label>
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-[13px] text-[#5d7378]">{open ? "מועדים נוספים שנוחים לי (לא חובה)" : "הערה (לא חובה)"}</span>
          <AutoTextarea
            minRows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={open ? "לדוגמה: גם ימי ראשון אחר הצהריים" : "רוצה להוסיף משהו?"}
            className="w-full rounded-[10px] border border-[#c7d8db] bg-white px-3 py-3 text-[15px] text-[#25383D] outline-none transition-[border,box-shadow] duration-200 placeholder:text-[#7b8f93] focus:border-[#00ACC1] focus:ring-2 focus:ring-[#00ACC1]/30"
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
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[#00ACC1] bg-[#00ACC1] px-5 text-[15px] font-semibold text-white transition-[background,box-shadow] duration-200 hover:bg-[#0098ab] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]"
          >
            שלח הצעה
          </button>
          <button
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[#c7d8db] bg-white px-5 text-[15px] font-semibold text-[#25383D] transition-[background,box-shadow] duration-200 hover:bg-white/60 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]"
          >
            ביטול
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default AltDateForm;