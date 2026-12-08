import { Pencil } from "lucide-react";

// גישה מהירה לעריכת פרטי ההרצאה — פותחת את קבוצת פרטי ההזמנה הקיימת במצב עריכה.
export default function EditDetailsButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[12.5px] font-bold text-primary transition-colors hover:bg-accent"
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> עריכת פרטי ההרצאה
    </button>
  );
}