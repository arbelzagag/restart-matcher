import { useState } from "react";
import { AlertCircle, Loader2, UserCheck } from "lucide-react";
import { formFromView, assignMissingOf, formatErrorsOf } from "@/lib/inquiry";
import { approvalOf, approvalValid } from "@/lib/approval-validity";
import { pastDateError } from "@/lib/assign-gate";
import AssignLecturerBlock from "./AssignLecturerBlock";
import AssignLectureDetails from "./AssignLectureDetails";
import AssignCompletion from "./AssignCompletion";
import AssignmentTerms from "./AssignmentTerms";

const str = (v) => String(v ?? "").trim();

// תוכן חלון השיבוץ, לפי הסדר: המרצה · פרטי ההרצאה והלקוח · השלמת הפרטים · אישור הלקוח · אישור השיבוץ.
// אותם תנאים שהשרת אוכף; הפעולה נפתחת ברגע שכולם מתקיימים — בלי שמירה נפרדת או רענון.
// direct — שיבוץ ישיר: הזמינות תואמה בשיחה ונרשמת בשרת יחד עם השיבוץ, ולכן אין עדיין אישור לבדוק.
export default function AssignmentForm({ opportunity: o, lecturer, editor, busy, error, onCancel, onConfirm, direct }) {
  const saved = formFromView(o);
  const current = editor?.form || saved;
  // הפרטים שחסרו בפתיחת החלון נשארים מוצגים גם בזמן ההקלדה.
  const [keys] = useState(() => assignMissingOf(current).map((f) => f.key));
  const [values, setValues] = useState(() => Object.fromEntries(["fee", ...keys].map((k) => [k, current[k] ?? ""])));
  // פנייה שכבר סומנה ״ללא חיוב ללקוח״ — הסימון מוצג מסומן מראש.
  const [noCharge, setNoChargeState] = useState(() => o.noClientCharge === true);
  // ״ללא חיוב״ מרוקן את המחיר בחלון; ביטול הסימון מחזיר את המחיר שהיה. בפנייה המחיר נמחק רק עם שיבוץ מוצלח.
  const [feeBefore, setFeeBefore] = useState("");
  const setNoCharge = (on) => {
    setNoChargeState(on);
    if (on) setFeeBefore(values.fee);
    setValues((p) => ({ ...p, fee: on ? "" : feeBefore }));
  };
  const [clientApproved, setClientApproved] = useState(false);

  const approval = approvalOf(o, lecturer.id);
  const valid = approvalValid(approval, o);
  const hasFee = str(values.fee) !== "";
  const free = noCharge || o.isVolunteer;
  const feeError = formatErrorsOf({ ...saved, fee: values.fee }).fee;
  const missing = assignMissingOf({ ...current, ...values });
  // חסימות ממשיות — מוצגות בבולטות. פרטים פתוחים — רמז שקט ליד הפעולה.
  const blocks = [
    pastDateError(current.date),
    !direct && !approval && "למרצה אין אישור זמינות פעיל להרצאה הזו",
    !direct && approval && !valid && "אישור הזמינות ניתן למועד אחר. יש לבקש מהמרצה זמינות למועד הנוכחי",
    editor?.scheduleDirty && "יש שינוי שלא נשמר במועד או במיקום ההרצאה. יש לשמור אותו לפני השיבוץ",
  ].filter(Boolean);
  const open = [
    feeError,
    !hasFee && !free && "יש להזין מחיר, או לסמן ״ללא חיוב ללקוח״",
    missing.length > 0 && `נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`,
    !clientApproved && "יש לסמן שהלקוח אישר את הפרטים",
  ].filter(Boolean);
  const ready = !blocks.length && !open.length;
  // רק פרטים שהשתנו נשמרים, באותה שמירה של הפנייה. ״ללא חיוב״: המחיר נמחק בשרת יחד עם השיבוץ, לא לפניו.
  const patch = editor
    ? Object.fromEntries(Object.entries(values).filter(([k, v]) => !(noCharge && k === "fee") && str(v) !== str(saved[k])))
    : {};
  const submit = () => ready && !busy && onConfirm({ patch, noCharge, clientApproved });
  // בקשות פתוחות של מרצים אחרים — נסגרות עם השיבוץ.
  const others = (o.invited || []).some((r) => r.lecturerId !== lecturer.id && r.sendStatus !== "draft" && r.status !== "cancelled");

  return (
    <div className="space-y-3">
      <AssignLecturerBlock lecturer={lecturer} approval={approval} valid={valid} direct={direct} preferred={(o.preferred || []).includes(lecturer.id)} />
      <AssignLectureDetails form={saved} />
      <AssignCompletion
        values={values}
        setValue={(k, v) => setValues((p) => ({ ...p, [k]: v }))}
        keys={keys}
        noCharge={noCharge}
        setNoCharge={setNoCharge}
        volunteer={o.isVolunteer}
        feeError={feeError}
        editable={!!editor}
      />
      <AssignmentTerms clientApproved={clientApproved} setClientApproved={setClientApproved} />

      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
        תישלח הודעה במערכת למרצה. ללקוח לא נשלחת הודעה.{others && " שאר הבקשות ייסגרו."}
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