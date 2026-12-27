import { useState } from "react";
import { AlertCircle, Loader2, UserCheck } from "lucide-react";
import { formFromView, assignMissingOf, formatErrorsOf } from "@/lib/inquiry";
import { approvalOf, approvalValid } from "@/lib/approval-validity";
import AssignLecturerBlock from "./AssignLecturerBlock";
import AssignLectureDetails from "./AssignLectureDetails";
import AssignCompletion from "./AssignCompletion";
import AssignmentTerms from "./AssignmentTerms";
import WhatWillBeSent from "./WhatWillBeSent";
import PaymentSplit from "./PaymentSplit";
import { splitOf, lecturerFeeError } from "@/lib/payment-split";

const str = (v) => String(v ?? "").trim();

// תוכן חלון השיבוץ, לפי הסדר: המרצה · פרטי ההרצאה והלקוח · השלמת הפרטים · אישור הלקוח · אישור השיבוץ.
// אותם תנאים שהשרת אוכף; הפעולה נפתחת ברגע שכולם מתקיימים — בלי שמירה נפרדת או רענון.
// tiers — מפתח התשלומים השמור; עד שהוא נטען אי אפשר לאשר.
// direct — שיבוץ ישיר: הזמינות תואמה בשיחה ונרשמת בשרת יחד עם השיבוץ, ולכן אין עדיין אישור לבדוק.
export default function AssignmentForm({ opportunity: o, lecturer, editor, busy, error, onCancel, onConfirm, tiers, direct }) {
  const saved = formFromView(o);
  const current = editor?.form || saved;
  // הפרטים שחסרו בפתיחת החלון נשארים מוצגים גם בזמן ההקלדה.
  const [keys] = useState(() => assignMissingOf(current).map((f) => f.key));
  const [values, setValues] = useState(() => Object.fromEntries(["fee", ...keys].map((k) => [k, current[k] ?? ""])));
  const [noCharge, setNoCharge] = useState(false);
  const [clientApproved, setClientApproved] = useState(false);
  // תגמול למרצה שניר קבע להזדמנות הזו. ריק — לפי מפתח התשלומים הקבוע.
  const [customFee, setCustomFee] = useState("");

  const approval = approvalOf(o, lecturer.id);
  const valid = approvalValid(approval, o);
  const hasFee = str(values.fee) !== "";
  const free = (noCharge && !hasFee) || o.isVolunteer;
  const feeError = formatErrorsOf({ ...saved, fee: values.fee }).fee;
  const priced = hasFee && !free && !feeError;
  const customSet = str(customFee) !== "";
  const split = priced && tiers ? splitOf(values.fee, customSet ? customFee : null, tiers) : null;
  const splitError = lecturerFeeError(priced ? values.fee : null, customFee);
  // התגמול שיישמר ויוצג למרצה: לפי החלוקה, או סכום שהוזן כשאין מחיר. null — ייקבע בתיאום.
  const lecturerFee = o.isVolunteer || splitError ? null : split ? split.lecturer : customSet && !splitError ? Number(customFee) : null;
  const missing = assignMissingOf({ ...current, ...values });
  // חסימות ממשיות — מוצגות בבולטות. פרטים פתוחים — רמז שקט ליד הפעולה.
  const blocks = [
    !direct && !approval && "למרצה אין אישור זמינות פעיל להרצאה הזו",
    !direct && approval && !valid && "אישור הזמינות ניתן למועד אחר. יש לבקש מהמרצה זמינות למועד הנוכחי",
    editor?.scheduleDirty && "יש שינוי שלא נשמר במועד או במיקום ההרצאה. יש לשמור אותו לפני השיבוץ",
  ].filter(Boolean);
  const open = [
    feeError,
    splitError,
    !hasFee && !free && "אי אפשר לשבץ בלי מחיר. יש להזין את המחיר שסוכם, או לסמן ״ללא חיוב ללקוח״",
    missing.length > 0 && `נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`,
    !clientApproved && "יש לסמן שהלקוח אישר את הפרטים",
  ].filter(Boolean);
  const ready = !blocks.length && !open.length && !!tiers;
  // רק פרטים שהשתנו נשמרים, באותה שמירה של הפנייה.
  const patch = editor ? Object.fromEntries(Object.entries(values).filter(([k, v]) => str(v) !== str(saved[k]))) : {};
  const submit = () => ready && !busy && onConfirm({ patch, noCharge: noCharge && !hasFee, clientApproved, lecturerFee });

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
      >
        <PaymentSplit
          price={feeError ? "" : values.fee}
          free={free}
          volunteer={o.isVolunteer}
          lecturerFee={customFee}
          setLecturerFee={setCustomFee}
          offeredFee={approval?.offeredFee ?? null}
          tiers={tiers}
        />
      </AssignCompletion>
      <WhatWillBeSent opportunity={o} lecturer={lecturer} fee={values.fee} free={free} lecturerFee={lecturerFee} />
      <AssignmentTerms clientApproved={clientApproved} setClientApproved={setClientApproved} />

      <div className="text-[12.5px] leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">מה קורה כשמאשרים</p>
        <ul className="mt-0.5 list-disc space-y-0.5 ps-4">
          <li>המרצה משובץ ומקבל הודעה במערכת. שאר בקשות הזמינות נסגרות, והתשובות נשמרות</li>
          <li>WhatsApp ומייל למרצה, ומייל אישור ללקוח, נשלחים רק בלחיצה במסך הבא</li>
          <li>שום דבר לא נשלח ללקוח אוטומטית</li>
        </ul>
      </div>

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