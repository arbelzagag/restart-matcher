import { useState } from "react";
import { AlertCircle, Loader2, UserCheck } from "lucide-react";
import { formFromView, assignMissingOf, formatErrorsOf } from "@/lib/inquiry";
import { approvalOf, approvalValid } from "@/lib/approval-validity";
import AssignLecturerBlock from "./AssignLecturerBlock";
import AssignLectureDetails from "./AssignLectureDetails";
import AssignCompletion from "./AssignCompletion";
import AssignmentTerms from "./AssignmentTerms";

const str = (v) => String(v ?? "").trim();

// תוכן חלון השיבוץ, לפי הסדר: המרצה · פרטי ההרצאה והלקוח · השלמת הפרטים · אישור הלקוח · אישור השיבוץ.
// אותם תנאים שהשרת אוכף; הפעולה נפתחת ברגע שכולם מתקיימים — בלי שמירה נפרדת או רענון.
export default function AssignmentForm({ opportunity: o, lecturer, editor, busy, error, onCancel, onConfirm }) {
  const saved = formFromView(o);
  const current = editor?.form || saved;
  // הפרטים שחסרו בפתיחת החלון נשארים מוצגים גם בזמן ההקלדה.
  const [keys] = useState(() => assignMissingOf(current).map((f) => f.key));
  const [values, setValues] = useState(() => Object.fromEntries(["fee", ...keys].map((k) => [k, current[k] ?? ""])));
  const [noCharge, setNoCharge] = useState(false);
  const [priceLater, setPriceLater] = useState(false);
  const [clientApproved, setClientApproved] = useState(false);

  const approval = approvalOf(o, lecturer.id);
  const valid = approvalValid(approval, o);
  const hasFee = str(values.fee) !== "";
  const free = (noCharge && !hasFee) || o.isVolunteer;
  const later = priceLater && !hasFee && !free;
  const feeError = formatErrorsOf({ ...saved, fee: values.fee }).fee;
  const missing = assignMissingOf({ ...current, ...values });
  // חסימות ממשיות — מוצגות בבולטות. פרטים פתוחים — רמז שקט ליד הפעולה.
  const blocks = [
    !approval && "למרצה אין אישור זמינות פעיל להרצאה הזו",
    approval && !valid && "אישור הזמינות ניתן למועד אחר. יש לבקש מהמרצה זמינות למועד הנוכחי",
    editor?.scheduleDirty && "יש שינוי שלא נשמר במועד או במיקום ההרצאה. יש לשמור אותו לפני השיבוץ",
  ].filter(Boolean);
  const open = [
    feeError,
    !hasFee && !free && !later && "יש להזין את המחיר שסוכם, לסמן ״ללא חיוב ללקוח״, או לאשר שהמחיר יושלם בהמשך",
    missing.length > 0 && `נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`,
    !clientApproved && "יש לסמן שהלקוח אישר את הפרטים",
  ].filter(Boolean);
  const ready = !blocks.length && !open.length;
  // רק פרטים שהשתנו נשמרים, באותה שמירה של הפנייה.
  const patch = editor ? Object.fromEntries(Object.entries(values).filter(([k, v]) => str(v) !== str(saved[k]))) : {};
  const submit = () => ready && !busy && onConfirm({ patch, noCharge: noCharge && !hasFee, priceLater: later, clientApproved });

  return (
    <div className="space-y-3">
      <AssignLecturerBlock lecturer={lecturer} approval={approval} valid={valid} preferred={(o.preferred || []).includes(lecturer.id)} />
      <AssignLectureDetails form={saved} />
      <AssignCompletion
        values={values}
        setValue={(k, v) => setValues((p) => ({ ...p, [k]: v }))}
        keys={keys}
        noCharge={noCharge}
        setNoCharge={setNoCharge}
        priceLater={priceLater}
        setPriceLater={setPriceLater}
        volunteer={o.isVolunteer}
        feeError={feeError}
        editable={!!editor}
      />
      <AssignmentTerms clientApproved={clientApproved} setClientApproved={setClientApproved} />

      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
        עם האישור המרצה ישובץ להרצאה, שאר בקשות הזמינות ייסגרו (התשובות נשמרות) והמרצה יקבל הודעה במערכת.
        הודעת WhatsApp ודוא״ל זימון למרצה נשלחים ידנית מהמסך הבא, וללקוח לא נשלחת הודעה אוטומטית.
      </p>

      {(error || blocks[0]) && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-[13px] font-semibold text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error || blocks[0]}
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost flex-1">ביטול</button>
        <button type="button" onClick={submit} disabled={busy || !ready} className="btn-primary flex-1">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> משבץ…</> : <><UserCheck className="h-4 w-4" /> אישור שיבוץ</>}
        </button>
      </div>
      {!blocks.length && !error && open[0] && <p className="text-center text-[12px] text-muted-foreground">{open[0]}</p>}
    </div>
  );
}