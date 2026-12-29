// טלפון או אימייל כטקסט, עם חלונית פעולות: חיוג / וואטסאפ או שליחה, העתקה ועריכה במקום.
// נפתחת כשעומדים על הפרט, ובמגע ובמקלדת בלחיצה. הקישורים רק נפתחים: שום הודעה לא נשלחת ושום דבר לא נרשם.
// onSave(value) — מחזיר { ok, errors }. בלי onSave אין עריכה, ופרט חסר נשאר ריק.
import { useRef, useState } from "react";
import { Copy, Loader2, Mail, Pencil, Phone, Plus } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { joinPhone, splitPhone, validateEmail, validatePhone } from "@/lib/account-validation";
import { formatIlPhone } from "@/lib/phone-format";
import { normalizePhone } from "@/lib/summons";
import { useHoverOpen } from "@/lib/use-hover-open";
import { cn } from "@/lib/utils";

const ACTION = "flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[12px] font-medium text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const ICON = { className: "h-[17px] w-[17px]", strokeWidth: 1.8, "aria-hidden": true };
const stop = (e) => e.stopPropagation();

const KINDS = {
  phone: {
    noun: "טלפון", copied: "המספר הועתק", saved: "הטלפון עודכן", inputMode: "tel", placeholder: "050-123-4567",
    show: (v) => formatIlPhone(v) || v,
    // אין כאן בורר קידומת, אז הדוגמה בהודעה מתחילה ב־0.
    check: (v) => { const { prefix, local } = splitPhone(v); return local ? validatePhone(prefix, local)?.replace("לדוגמה: 50-", "לדוגמה: 050-") : "יש להזין מספר טלפון"; },
    clean: (v) => { const { prefix, local } = splitPhone(v); return joinPhone(prefix, local); },
  },
  email: {
    noun: "אימייל", copied: "הכתובת הועתקה", saved: "האימייל עודכן", inputMode: "email", placeholder: "name@company.co.il",
    show: (v) => v,
    check: (v) => (v.trim() ? validateEmail(v) : "יש להזין כתובת אימייל"),
    clean: (v) => v.trim(),
  },
};

export default function ContactValue({ kind, value, name, onSave, className }) {
  const k = KINDS[kind];
  const [editing, setEditing] = useState(false);
  const { open, setOpen, clicked, hover } = useHoverOpen({ held: editing });
  const button = useRef(null);
  const shown = value ? k.show(value) : "";
  if (!value && !onSave) return null;

  const change = (next, byClick) => { if (!next) setEditing(false); setOpen(next, byClick); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(shown); toast.success(k.copied); }
    catch { toast.error("ההעתקה לא הצליחה", { description: shown }); }
  };
  const digits = kind === "phone" ? normalizePhone(value) : "";

  return (
    <Popover open={open} onOpenChange={(next) => change(next)}>
      <PopoverAnchor asChild>
        <button
          ref={button}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={value ? `${k.noun} של ${name}: ${shown}` : `הוספת ${k.noun} ל${name}`}
          {...(value ? hover : {})}
          onClick={(e) => { e.stopPropagation(); if (!value) setEditing(true); change(true, true); }}
          onKeyDown={stop}
          className={cn(
            "relative z-10 inline-flex min-h-8 max-w-full items-center rounded text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            value ? "decoration-1 underline-offset-4 hover:text-primary hover:underline" : "contact-add gap-1 text-[13px] text-muted-foreground hover:text-primary",
            value && open && "text-primary underline",
            className,
          )}
        >
          {value ? <span dir="ltr" className="truncate tabular-nums">{shown}</span> : <><Plus className="h-3.5 w-3.5" aria-hidden="true" />הוספה</>}
        </button>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        sideOffset={4}
        collisionPadding={12}
        dir="rtl"
        aria-label={`${k.noun} של ${name}`}
        className="w-64 p-3 pb-2 duration-200"
        {...hover}
        onOpenAutoFocus={(e) => !clicked.current && e.preventDefault()}
        onInteractOutside={(e) => button.current?.contains(e.target) && e.preventDefault()}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (clicked.current) button.current?.focus(); }}
        onClick={stop}
        onKeyDown={stop}
      >
        <div className="truncate text-[14px] font-semibold text-foreground">{name}</div>
        {editing ? (
          <EditForm k={k} name={name} value={shown} onSave={onSave} onCancel={() => (value ? setEditing(false) : change(false))} onDone={() => { toast.success(k.saved); change(false); }} />
        ) : (
          <>
            <div dir="ltr" className="mt-0.5 break-all text-right text-[12.5px] tabular-nums text-muted-foreground">{shown}</div>
            <div className="mt-2 flex gap-1 border-t border-border pt-1.5">
              {kind === "phone" ? (
                <>
                  <a href={`tel:+${digits}`} className={ACTION}><Phone {...ICON} />חיוג</a>
                  <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className={ACTION}><WhatsAppIcon />וואטסאפ</a>
                </>
              ) : (
                <a href={`mailto:${value}`} className={ACTION}><Mail {...ICON} />שליחה</a>
              )}
              <button type="button" onClick={copy} className={ACTION}><Copy {...ICON} />העתקה</button>
              {onSave && <button type="button" onClick={() => setEditing(true)} className={ACTION}><Pencil {...ICON} />עריכה</button>}
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

function EditForm({ k, name, value, onSave, onCancel, onDone }) {
  const [text, setText] = useState(value);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const msg = k.check(text);
    if (msg) return setError(msg);
    setBusy(true);
    const res = await onSave(k.clean(text)).catch((err) => ({ ok: false, errors: { _form: err.message } }));
    setBusy(false);
    if (!res?.ok) return setError(Object.values(res?.errors || {})[0] || "השמירה נכשלה, כדאי לנסות שוב");
    onDone();
  };
  return (
    <form onSubmit={submit} noValidate className="mt-2 pb-1">
      <input
        autoFocus
        dir="ltr"
        inputMode={k.inputMode}
        value={text}
        placeholder={k.placeholder}
        onChange={(e) => { setText(e.target.value); setError(""); }}
        aria-label={`${k.noun} של ${name}`}
        aria-invalid={!!error}
        className="h-9 w-full rounded-lg border border-border bg-card px-3 text-[14px] outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-destructive"
      />
      {error && <p role="alert" className="mt-1 text-[12.5px] text-destructive">{error}</p>}
      <div className="mt-2 flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="btn-ghost !h-8 !px-3 !text-[13px]">ביטול</button>
        <button type="submit" disabled={busy} className="btn-primary !h-8 !px-3.5 !text-[13px]">{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}שמירה</button>
      </div>
    </form>
  );
}
