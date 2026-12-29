import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  MAX_VALUE_NAME, adminCreateValue, adminRenameValue, adminHideValue, adminSetValueLecturers, adminMergeValues,
} from "@/lib/values-admin-fns";
import ValueLecturerPicker from "./ValueLecturerPicker";
import { lecturersText, inquiriesText } from "./value-status";

const FIELD = "h-11 w-full rounded-lg border border-border bg-background px-3 text-[16px] focus:border-primary focus:outline-none";

function Shell({ title, description, children, submit, disabled, busy, error, onSubmit, onClose }) {
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent dir="rtl" className="max-h-[90dvh] max-w-[520px] overflow-y-auto text-right">
        <form onSubmit={(e) => { e.preventDefault(); if (!disabled && !busy) onSubmit(); }} className="space-y-4">
          <DialogHeader className="text-right sm:text-right">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          {error && <p role="alert" className="text-[14px] font-semibold text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:justify-start sm:space-x-0">
            <button type="submit" disabled={disabled || busy} className="h-10 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground disabled:opacity-40">{busy ? "שומר…" : submit}</button>
            <button type="button" disabled={busy} onClick={onClose} className="h-10 rounded-lg border border-border px-5 text-[15px] font-semibold">ביטול</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const Impact = ({ children }) => <ul className="list-disc space-y-1 rounded-xl bg-muted/60 py-3 pe-4 ps-8 text-[14px] text-foreground">{children}</ul>;

function NameField({ value, onChange }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[14px] font-semibold">שם</span>
      <input autoFocus value={value} maxLength={MAX_VALUE_NAME} onChange={(e) => onChange(e.target.value)} className={FIELD} />
    </label>
  );
}

function CreateDialog({ lecturers, ...shell }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("value");
  const [ids, setIds] = useState([]);
  return (
    <Shell {...shell} title="הוספת ערך או נושא" description="הוא יופיע בטופס הלקוחות ברגע שיש לו לפחות מרצה אחד." submit="הוספה" disabled={!name.trim()}
      onSubmit={() => shell.run(() => adminCreateValue({ data: { name, type, lecturerIds: ids } }), "נוסף לרשימה")}>
      <NameField value={name} onChange={setName} />
      <fieldset>
        <legend className="mb-1.5 text-[14px] font-semibold">סוג</legend>
        <div className="flex gap-5">
          {[["value", "ערך"], ["topic", "נושא"]].map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 text-[15px]">
              <input type="radio" name="value-type" checked={type === k} onChange={() => setType(k)} className="h-4 w-4 accent-primary" /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <p className="text-[14px] font-semibold">אילו מרצים מדברים על זה?</p>
        <ValueLecturerPicker lecturers={lecturers} value={ids} onChange={setIds} />
        {!ids.length && <p className="text-[13px] text-muted-foreground">אפשר להוסיף גם בלי מרצה, ולשייך אחר כך.</p>}
      </div>
    </Shell>
  );
}

function RenameDialog({ value, ...shell }) {
  const [name, setName] = useState(value.name);
  return (
    <Shell {...shell} title={`שינוי שם: ״${value.name}״`} description="השם החדש יחליף את הישן בכל המערכת." submit="שמירת השם" disabled={!name.trim() || name.trim() === value.name}
      onSubmit={() => shell.run(() => adminRenameValue({ data: { id: value.id, name } }), "השם עודכן")}>
      <NameField value={name} onChange={setName} />
      <Impact>
        <li>השם יתעדכן בטופס הלקוחות, אצל המרצים ובפניות שכבר נבחר בהן ({lecturersText(value.lecturerIds.length)}, {inquiriesText(value.inquiries)}).</li>
        <li>במאנדי תיווצר תווית חדשה בשם החדש. התווית הישנה תישאר שם, ופנייה תעבור לחדשה רק בשמירה הבאה שלה.</li>
      </Impact>
    </Shell>
  );
}

function LecturersDialog({ value, lecturers, ...shell }) {
  const [ids, setIds] = useState(value.lecturerIds);
  const added = ids.filter((i) => !value.lecturerIds.includes(i)).length;
  const removed = value.lecturerIds.filter((i) => !ids.includes(i)).length;
  return (
    <Shell {...shell} title={`המרצים של ״${value.name}״`} description="מי שמסומן יוצע ללקוחות שמחפשים את הערך הזה." submit="שמירה" disabled={!added && !removed}
      onSubmit={() => shell.run(() => adminSetValueLecturers({ data: { id: value.id, lecturerIds: ids } }), "המרצים עודכנו")}>
      <ValueLecturerPicker lecturers={lecturers} value={ids} assigned={value.lecturerIds} onChange={setIds} />
      {!ids.length && !value.hidden && <p className="text-[14px] font-semibold text-amber-800">בלי אף מרצה, הערך לא יופיע בטופס הלקוחות.</p>}
    </Shell>
  );
}

function HideDialog({ value, ...shell }) {
  return (
    <Shell {...shell} title={`להסתיר את ״${value.name}״?`} description="הערך לא נמחק. אפשר להחזיר אותו בכל רגע." submit="הסתרה"
      onSubmit={() => shell.run(() => adminHideValue({ data: { id: value.id, hidden: true } }), "הערך הוסתר")}>
      <Impact>
        <li>הוא יירד מטופס הלקוחות ומהרשימות שבוחרים מהן.</li>
        <li>{value.lecturerIds.length ? `הוא יישאר רשום אצל ${lecturersText(value.lecturerIds.length)} שכבר בחרו בו.` : "אין מרצים שמשויכים אליו."}</li>
        <li>{value.inquiries ? `הוא ימשיך להופיע ב${value.inquiries > 1 ? "-" : ""}${inquiriesText(value.inquiries)} שכבר נבחר בהן, ובדוחות.` : "הוא לא נבחר באף פנייה."}</li>
      </Impact>
    </Shell>
  );
}

function MergeDialog({ value, values, ...shell }) {
  const [intoId, setIntoId] = useState("");
  const into = values.find((v) => v.id === intoId);
  return (
    <Shell {...shell} title={`איחוד ״${value.name}״ עם ערך אחר`} description="מתאים כשאותו דבר רשום פעמיים בשמות שונים." submit="איחוד" disabled={!into}
      onSubmit={() => shell.run(() => adminMergeValues({ data: { fromId: value.id, intoId } }), "הערכים אוחדו")}>
      <label className="block space-y-1.5">
        <span className="text-[14px] font-semibold">איזה שם נשאר?</span>
        <select value={intoId} onChange={(e) => setIntoId(e.target.value)} className={FIELD}>
          <option value="">בחירה מהרשימה</option>
          {values.filter((v) => !v.hidden && v.id !== value.id).map((v) => <option key={v.id} value={v.id}>{v.name} ({v.typeLabel})</option>)}
        </select>
      </label>
      {into && (
        <Impact>
          <li>המרצים והפניות של ״{value.name}״ יעברו אל ״{into.name}״ ({lecturersText(value.lecturerIds.length)}, {inquiriesText(value.inquiries)}). מי שכבר רשום בשניהם לא יוכפל.</li>
          <li>״{value.name}״ יוסתר מהרשימות.</li>
          <li>במאנדי התווית הישנה תישאר, ופנייה תתעדכן שם רק בשמירה הבאה שלה.</li>
        </Impact>
      )}
    </Shell>
  );
}

const DIALOGS = { create: CreateDialog, rename: RenameDialog, lecturers: LecturersDialog, hide: HideDialog, merge: MergeDialog };

// open: { kind, value }. apply מריץ את הפעולה ומחזיר את השגיאה, אם הייתה — ואז החלון נשאר פתוח.
export default function ValueDialogs({ open, values, lecturers, apply, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const View = DIALOGS[open.kind];
  const run = async (action, done) => {
    setBusy(true);
    setError(null);
    const message = await apply(action, done);
    setBusy(false);
    if (message) setError(message);
    else onClose();
  };
  return <View value={open.value} values={values} lecturers={lecturers} run={run} busy={busy} error={error} onClose={onClose} />;
}
