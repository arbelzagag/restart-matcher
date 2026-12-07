import MultiSelectDropdown from "@/components/contact-form/MultiSelectDropdown";
import { MAX_LECTURERS, CHOOSE_TOGETHER } from "@/lib/contact-form-defaults";

// בחירה מדורגת של עד 3 מרצים: שדה שנפתח לרשימה עם חיפוש ותיבות סימון.
export default function LecturerMultiSelect({ id, value = [], lecturers, onChange, invalid, aria }) {
  return (
    <MultiSelectDropdown id={id} value={value} items={lecturers} onChange={onChange} invalid={invalid} aria={aria} max={MAX_LECTURERS} numbered exclusive={CHOOSE_TOGETHER}
      placeholder={`בחירת מרצים (עד ${MAX_LECTURERS})`} searchPlaceholder="חיפוש מרצה לפי שם" emptyText="לא נמצא מרצה בשם הזה" clearLabel="אין העדפה" />
  );
}