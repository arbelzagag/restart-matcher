import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Info, Plus, UserPen, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { base44 } from "@/api/base44Client";
import { adminLoadLecturerChange, adminMarkLecturerChangeSeen } from "@/lib/lecturer-change-fns";
import { notifyLecturerChangesSeen } from "@/lib/lecturer-changes-pending";
import { CHANGE_FIELD_LABELS, PAYMENT_FIELDS, VALUES_FIELD } from "@/lib/lecturer-change-fields";
import { LECTURE_MODES, REGIONS, LANGUAGES, toLabels } from "@/lib/lecturer-enums";
import { formatIlPhone } from "@/lib/phone-format";

// "עדכונים מהמרצה" — מה המרצה שינה בעצמו בפרופיל, לידיעת הצוות. אין אישור: השינויים כבר בתוקף, ואם צריך מתקנים בעריכה.
// הכניסה לעמוד המרצה מסמנת את השינויים כנצפו → ההתראה בתפריט ובמאגר יורדת. התיבה נשארת עוד 7 ימים (השרת קובע).
// מקור הנתונים והחוקים: src/lib/lecturer-change-fns.js.

// רשימות שמוצגות כתגיות: נוסף (+, ירוק), הוסר (X, אדום), ללא שינוי (אפור). המקרא ב-tooltip ליד הכותרת.
const LIST_OPTIONS = { lecture_modes: LECTURE_MODES, regions: REGIONS, languages: LANGUAGES };
const isList = (field) => field === VALUES_FIELD || !!LIST_OPTIONS[field];
const listLabels = (field, arr) => (field === VALUES_FIELD ? arr || [] : toLabels(LIST_OPTIONS[field], arr));

const KIND = {
  added: { Icon: Plus, cls: "border-green-300 bg-green-50 text-green-800", label: "נוסף" },
  removed: { Icon: X, cls: "border-red-200 bg-red-50 text-red-700", label: "הוסר" },
  same: { Icon: null, cls: "border-border bg-card text-muted-foreground", label: "ללא שינוי" },
};

function diffList(from, to) {
  return [
    ...to.filter((n) => !from.includes(n)).map((name) => ({ name, kind: "added" })),
    ...from.filter((n) => !to.includes(n)).map((name) => ({ name, kind: "removed" })),
    ...from.filter((n) => to.includes(n)).map((name) => ({ name, kind: "same" })),
  ];
}

const whenText = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
};

export default function LecturerChangesNotice({ lecturerId, onValuesChanged }) {
  const load = useServerFn(adminLoadLecturerChange);
  const markSeen = useServerFn(adminMarkLecturerChangeSeen);
  const [change, setChange] = useState(null);
  const onValuesRef = useRef(onValuesChanged);
  onValuesRef.current = onValuesChanged;

  const reload = useCallback(async () => {
    const res = await load({ data: { lecturer_id: lecturerId } }).catch(() => null);
    setChange(res);
    // הערכים בכרטיס הזהות מתעדכנים לפי מה שהמרצה בחר.
    const values = res?.items.find((i) => i.field === VALUES_FIELD);
    if (values) onValuesRef.current?.(values.to);
    // הכניסה לעמוד = צפייה: ההתראה יורדת בלי פעולת אישור.
    if (res && !res.seen_at) {
      const marked = await markSeen({ data: { lecturer_id: lecturerId } }).catch(() => null);
      if (marked?.ok) notifyLecturerChangesSeen();
    }
  }, [lecturerId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { reload(); }, [reload]);

  // שינוי נוסף של המרצה בזמן שהעמוד פתוח — מוצג מיד (ונחשב כנצפה).
  useEffect(() => {
    let timer = null;
    let unsubscribe = null;
    try {
      unsubscribe = base44.entities.LecturerChange.subscribe((event) => {
        if (event?.data?.lecturer_id && event.data.lecturer_id !== lecturerId) return;
        clearTimeout(timer);
        timer = setTimeout(reload, 400);
      });
    } catch {
      // אין זמן-אמת — התיבה מתעדכנת בכניסה הבאה לעמוד
    }
    return () => {
      clearTimeout(timer);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [lecturerId, reload]);

  return <LecturerChangesView change={change} />;
}

// התצוגה עצמה — בלי טעינה ובלי סימון צפייה (מופרדת כדי שאפשר יהיה להציג אותה גם עם נתוני דוגמה).
export function LecturerChangesView({ change }) {
  if (!change?.items?.length) return null;

  const payment = change.items.filter((i) => PAYMENT_FIELDS.includes(i.field));
  const others = change.items.filter((i) => !PAYMENT_FIELDS.includes(i.field));
  const hasLists = others.some((i) => isList(i.field));

  return (
    <section aria-label="עדכונים מהמרצה" className="lp-card rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-[16px] font-bold text-amber-900">
          <UserPen className="h-[18px] w-[18px] text-amber-600" /> עדכונים מהמרצה
        </h2>
        <span className="text-[13px] text-amber-800/80">{whenText(change.last_changed_at)}</span>
        {hasLists && <Legend />}
      </div>
      <p className="mt-1 text-[13px] text-amber-900/80">השינויים כבר בתוקף ואין צורך לאשר אותם. אם משהו לא מתאים, אפשר לתקן בעריכה.</p>

      <ul className="mt-4 space-y-3">
        {others.map((item) => (
          <Row key={item.field} label={CHANGE_FIELD_LABELS[item.field]}>
            <ChangeValue item={item} />
          </Row>
        ))}
        {payment.length > 0 && (
          <Row label="פרטי תשלום">
            עודכנו: <span className="font-semibold">{payment.map((i) => CHANGE_FIELD_LABELS[i.field]).join(" · ")}</span>
            <span className="block text-[13px] text-muted-foreground">הפרטים העדכניים מופיעים בכרטיס פרטי התשלום</span>
          </Row>
        )}
      </ul>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <li className="flex flex-col gap-1 border-b border-amber-200/70 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
      <span className="w-28 shrink-0 text-[13px] font-semibold text-amber-900">{label}</span>
      <div className="min-w-0 flex-1 text-[14px] text-foreground">{children}</div>
    </li>
  );
}

// הצגת שינוי בודד לפי סוג השדה.
function ChangeValue({ item }) {
  const { field, from, to } = item;

  if (isList(field)) {
    const tags = diffList(listLabels(field, from), listLabels(field, to));
    if (!tags.length) return <span className="text-muted-foreground">הרשימה רוקנה</span>;
    return (
      <div className="flex flex-wrap items-center gap-2">
        {tags.map(({ name, kind }) => {
          const { Icon, cls, label } = KIND[kind];
          return (
            <span key={name} title={label} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[13px] font-medium ${cls}`}>
              {name}
              {Icon && <Icon aria-label={label} className="h-3.5 w-3.5 shrink-0" />}
            </span>
          );
        })}
      </div>
    );
  }

  if (field === "profile_media_url") {
    return <span>{!from ? "נוספה תמונה" : !to ? "התמונה הוסרה" : "התמונה הוחלפה"}</span>;
  }

  if (field === "bio") {
    return (
      <div>
        <span>{!from ? "נוסף ביו" : !to ? "הביו נמחק" : "הביו עודכן"}</span>
        {from && (
          <details className="mt-1">
            <summary className="cursor-pointer text-[13px] font-medium text-amber-800">הנוסח הקודם</summary>
            <p className="mt-1.5 whitespace-pre-line rounded-lg border border-border bg-card p-3 text-[13px] text-muted-foreground">{from}</p>
          </details>
        )}
      </div>
    );
  }

  // שם / טלפון: מה היה ← מה עכשיו.
  const show = (v) => (field === "phone" ? formatIlPhone(v) : v) || "—";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span dir="auto" className="text-muted-foreground">{show(from)}</span>
      <ArrowLeft aria-label="הוחלף ב" className="h-4 w-4 shrink-0 text-amber-600" />
      <span dir="auto" className="font-semibold">{show(to)}</span>
    </span>
  );
}

function Legend() {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-label="הסבר הסימנים" className="flex h-6 w-6 items-center justify-center rounded-full text-amber-700 hover:bg-amber-100">
            <Info className="h-4 w-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" dir="rtl" className="max-w-[280px] text-right text-[12.5px] leading-relaxed">
          <span className="flex items-center gap-1"><Plus className="h-3.5 w-3.5 text-green-700" /> ירוק: נוסף על ידי המרצה</span>
          <span className="flex items-center gap-1"><X className="h-3.5 w-3.5 text-red-600" /> אדום: הוסר על ידי המרצה</span>
          <span className="block">אפור, בלי סימן: נשאר ללא שינוי</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
