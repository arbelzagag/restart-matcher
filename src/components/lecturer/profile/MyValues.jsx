import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, Loader2, Pencil, Tags, XCircle } from "lucide-react";
import { toast } from "sonner";
import MultiSelectDropdown from "@/components/contact-form/MultiSelectDropdown";
import { getMyValuesRequest, proposeMyValues } from "@/lib/lecturer-request-fns";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";

// כמה זמן אחרי ההחלטה עוד מראים למרצה שההצעה אושרה / נדחתה.
const RECENT_MS = 14 * 24 * 60 * 60 * 1000;

const Tag = ({ children }) => (
  <span className="rounded-md border border-primary/25 bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-foreground">{children}</span>
);

// הערכים של המרצה — כתגיות ברורות, באותה שפה כמו בעמוד המרצה אצל הצוות.
// עיפרון פותח בחירה של עד 3 ערכים, שנשלחת כהצעה; הערכים משתנים רק אחרי אישור הצוות.
export function MyValues({ values = [] }) {
  const load = useServerFn(getMyValuesRequest);
  const propose = useServerFn(proposeMyValues);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState([]);
  const [sending, setSending] = useState(false);

  const reload = () => load().then(setData).catch(() => setData(null));
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (id) => data?.values.find((v) => v.id === id)?.name;
  const current = data ? data.selected.map(nameOf).filter(Boolean) : values;
  const request = data?.request;
  const pending = request?.status === "pending";
  const recent = request && !pending && request.decided_at && Date.now() - new Date(request.decided_at).getTime() < RECENT_MS;

  const startEdit = () => {
    setSelected(pending ? request.value_ids : data.selected);
    setEditing(true);
  };

  const send = async () => {
    setSending(true);
    const res = await propose({ data: { value_ids: selected } }).catch(() => ({ ok: false }));
    setSending(false);
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "שליחת ההצעה נכשלה, נסו שוב");
    toast.success("ההצעה נשלחה לצוות לאישור");
    setEditing(false);
    reload();
  };

  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <Tags className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">הערכים שלי</h3>
        {data && !editing && (
          <button
            type="button"
            onClick={startEdit}
            aria-label="הצעת שינוי בערכים"
            title="הצעת שינוי בערכים"
            className="flex h-7 w-7 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {current.length === 0 ? <span className="text-sm text-muted-foreground">עוד לא הוגדרו ערכים</span> : current.map((v) => <Tag key={v}>{v}</Tag>)}
      </div>

      {editing ? (
        <div className="mt-3 max-w-md">
          <MultiSelectDropdown
            id="my-values"
            value={selected}
            items={data.values}
            onChange={setSelected}
            max={MAX_LECTURER_VALUES}
            placeholder={`בחירת עד ${MAX_LECTURER_VALUES} ערכים`}
            searchPlaceholder="חיפוש ערך"
            emptyText="לא נמצא ערך כזה"
            clearLabel="ניקוי"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">עד {MAX_LECTURER_VALUES} ערכים. השינוי ייכנס לתוקף אחרי אישור הצוות</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={send} disabled={sending || selected.length === 0} className="btn-primary">
              {sending && <Loader2 className="h-4 w-4 animate-spin" />} שליחה לאישור
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">ביטול</button>
          </div>
        </div>
      ) : pending ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            הצעת שינוי ממתינה לאישור הצוות: <span className="font-semibold">{request.value_ids.map(nameOf).filter(Boolean).join(" · ")}</span>
          </span>
        </div>
      ) : recent ? (
        <p className={`mt-3 flex items-center gap-1.5 text-[13px] ${request.status === "approved" ? "text-green-700" : "text-muted-foreground"}`}>
          {request.status === "approved" ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {request.status === "approved" ? "הצעת השינוי שלך אושרה" : "הצעת השינוי האחרונה שלך לא אושרה"}
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">לפי הערכים האלה ניר מתאים לך הרצאות</p>
      )}
    </div>
  );
}

export default MyValues;
