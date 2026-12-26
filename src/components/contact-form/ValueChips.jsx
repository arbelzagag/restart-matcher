import MultiSelectDropdown from "@/components/contact-form/MultiSelectDropdown";
import { MAX_VALUES } from "@/lib/contact-form-defaults";

// בחירת ערכים ונושאים מתוך מה שהמרצים מעבירים — שדה שנפתח לרשימה, עד 3.
export default function ValueChips({ id, value = [], values, onChange, invalid, aria }) {
  return (
    <MultiSelectDropdown id={id} value={value} items={values} onChange={onChange} invalid={invalid} aria={aria} max={MAX_VALUES}
      placeholder={`בחירת ערכים (עד ${MAX_VALUES})`} searchPlaceholder="חיפוש ערך" emptyText="לא נמצא ערך כזה" clearLabel="ניקוי" />
  );
}