// הערת בדיקה (26.12): לוודא שה-builder רואה את בראנץ׳ התצוגה למרצה. למחוק בשינוי הבא.
import { useCallback, useState } from "react";
import { LectureDetailsContext } from "@/lib/lecture-details-context";
import LectureDetailsSheet from "@/components/lecturer/LectureDetailsSheet";
import CalendarOverlay from "@/components/lecturer/calendar/CalendarOverlay";

// ספק גלובלי לאזור המרצה: חלון ״פרטי ההרצאה״ אחד לכל המסכים, ולוח בשכבה עבור ״הצג בלוח״ מתוך החלון.
export default function LectureDetailsProvider({ children }) {
  const [target, setTarget] = useState(null);
  const [calendarFocus, setCalendarFocus] = useState(null);

  const open = useCallback((opportunityId, preview = null, { fromCalendar = false } = {}) => {
    if (opportunityId) setTarget({ opportunityId, preview, fromCalendar });
  }, []);

  // ״הצג בלוח״: סוגרים את החלון ופותחים את הלוח על יום ההרצאה, עם האירוע מודגש.
  const showInCalendar = (details) => {
    setTarget(null);
    setCalendarFocus({ id: details.calendarId, date: details.date });
  };

  return (
    <LectureDetailsContext.Provider value={open}>
      {children}
      <LectureDetailsSheet
        target={target}
        onClose={() => setTarget(null)}
        onShowCalendar={target?.fromCalendar ? null : showInCalendar}
      />
      <CalendarOverlay focus={calendarFocus} onClose={() => setCalendarFocus(null)} />
    </LectureDetailsContext.Provider>
  );
}
