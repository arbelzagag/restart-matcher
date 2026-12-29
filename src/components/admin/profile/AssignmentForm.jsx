import { useState } from "react";
import { AlertCircle, Loader2, UserCheck } from "lucide-react";
import { formFromView, assignMissingOf, formatErrorsOf } from "@/lib/inquiry";
import { approvalOf, approvalValid } from "@/lib/approval-validity";
import { pastDateError } from "@/lib/assign-gate";
import AssignLecturerBlock from "./AssignLecturerBlock";
import AssignLectureDetails from "./AssignLectureDetails";
import AssignCompletion from "./AssignCompletion";
import AssignmentTerms from "./AssignmentTerms";
import WhatWillBeSent from "./WhatWillBeSent";
import PaymentSplit from "./PaymentSplit";
import { splitOf, lecturerFeeError } from "@/lib/payment-split";

const str = (v) => String(v ?? "").trim();
// ״מחיר, משתתפים ואישור הלקוח״
const listOf = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} ו${a.at(-1)}` : a[0]);

// תוכן חלון השיבוץ: המרצה, מה שכבר ידוע בקצרה, ומתחת רק ״מה נשאר״ — מחיר ופרטים שחסרים, ואישור הלקוח.
// כשיש חסימה (מועד שעבר, אישור למועד אחר) מוצגת רק הסיבה, בלי שדות שאין טעם למלא.
// אותם תנאים שהשרת אוכף; הפעולה נפתחת ברגע שכולם מתקיימים — בלי שמירה נפרדת או רענון.
// tiers — מפתח התשלומים השמור; עד שהוא נטען אי אפשר לאשר.
// direct — שיבוץ ישיר: הזמינות תואמה בשיחה ונרשמת בשרת יחד עם השיבוץ, ולכן אין עדיין אישור לבדוק.
export default function AssignmentForm({ opportunity: o, lecturer, editor, busy, error, onCancel, onConfirm, tiers, direct }) {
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
  // תגמול למרצה שניר קבע להזדמנות הזו. ריק — לפי מפתח התשלומים הקבוע.
  const [customFee, setCustomFee] = useState("");
  // מחיר שכבר נקבע (או ״ללא חיוב״) מוצג בסיכום; השדה נפתח רק כשחסר מחיר או כשרוצים לשנות.
  const [showFee, setShowFee] = useState(() => str(current.fee) === "" && o.noClientCharge !== true && !o.isVolunteer);

  const approval = approvalOf(o, lecturer.id);
  const valid = approvalValid(approval, o);
  const hasFee = str(values.fee) !== "";
  const free = noCharge || o.isVolunteer;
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
    pastDateError(current.date),
    !direct && !approval && "למרצה אין אישור זמינות פעיל להרצאה הזו",
    !direct && approval && !valid && "אישור הזמינות ניתן למועד אחר. יש לבקש מהמרצה זמינות למועד הנוכחי",
    editor?.scheduleDirty && "יש שינוי שלא נשמר במועד או במיקום ההרצאה. יש לשמור אותו לפני השיבוץ",
  ].filter(Boolean);
  const open = [
    feeError ? "מחיר תקין" : !hasFee && !free && "מחיר",
    splitError && "תגמול תקין למרצה",
    ...missing.map((f) => f.label),
    !clientApproved && "אישור הלקוח",
  ].filter(Boolean);
  const ready = !blocks.length && !open.length && !!tiers;
  // רק פרטים שהשתנו נשמרים, באותה שמירה של הפנייה. ״ללא חיוב״: המחיר נמחק בשרת יחד עם השיבוץ, לא לפניו.
  const patch = editor
    ? Object.fromEntries(Object.entries(values).filter(([k, v]) => !(noCharge && k === "fee") && str(v) !== str(saved[k])))
    : {};
  const submit = () => ready && !busy && onConfirm({ patch, noCharge, clientApproved, lecturerFee });
  // בקשות פתוחות של מרצים אחרים — נסגרות עם השיבוץ.
  const others = (o.invited || []).some((r) => r.lecturerId !== lecturer.id && r.sendStatus !== "draft" && r.status !== "cancelled");

  const priceText = hasFee ? `₪${Number(values.fee).toLocaleString("he-IL")}` : o.isVolunteer ? "בהתנדבות" : noCharge ? "ללא חיוב" : "";

  return (
    <div className="space-y-3.5">
      <AssignLecturerBlock lecturer={lecturer} approval={approval} valid={valid} direct={direct} preferred={(o.preferred || []).includes(lecturer.id)} />
      <AssignLectureDetails form={saved} price={showFee ? "" : priceText} onEditPrice={editor && !blocks.length ? () => setShowFee(true) : undefined} />

      {blocks.length === 0 && (
        <section aria-labelledby="assign-left" className="space-y-3 pt-1">
          <h3 id="assign-left" className="text-[15px] font-bold text-foreground">מה נשאר</h3>
          <AssignCompletion
            values={values}
            setValue={(k, v) => setValues((p) => ({ ...p, [k]: v }))}
            keys={keys}
            showFee={showFee || !!feeError}
            noCharge={noCharge}
            setNoCharge={setNoCharge}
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
          <details className="text-[13px]">
            <summary className="cursor-pointer font-semibold text-primary">מה רואה הלקוח ומה רואה המרצה</summary>
            <div className="mt-2">
              <WhatWillBeSent opportunity={o} lecturer={lecturer} fee={values.fee} free={free} lecturerFee={lecturerFee} />
            </div>
          </details>
          <AssignmentTerms clientApproved={clientApproved} setClientApproved={setClientApproved} />
        </section>
      )}

      {(error || blocks[0]) && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#fde9eb] px-3.5 py-2.5 text-[14px] font-semibold text-[#a8222f]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error || blocks[0]}
        </div>
      )}

      {!blocks.length && (
        <p className="border-t border-border pt-3 text-[13px] leading-relaxed text-muted-foreground">
          למרצה תישלח הודעה במערכת{others && ", ושאר הבקשות ייסגרו"}. ללקוח לא נשלח כלום אוטומטית, מייל האישור נשלח בלחיצה במסך הבא.
        </p>
      )}

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={submit} disabled={busy || !ready} className="btn-primary flex-1">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> משבץ…</> : <><UserCheck className="h-4 w-4" /> אישור שיבוץ</>}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost">ביטול</button>
      </div>
      {!blocks.length && open.length > 0 && (
        <p role="status" className="text-center text-[13px] font-semibold text-[#8a5a12]">{open.length === 1 ? "חסר" : "חסרים"}: {listOf(open)}</p>
      )}
    </div>
  );
}