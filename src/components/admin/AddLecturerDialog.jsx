// דיאלוג הוספת מרצה — ניר מזין שם מלא ואימייל. אם כבר קיים כרטיס עם אותו אימייל,
// מוצג קישור לכרטיס הקיים ולא נוצרת רשומה כפולה. אחרת, השמירה עוברת דרך adminSaveRecord.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, UserPlus, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminSaveRecord } from "@/lib/data-fns";
import { unwrap, errorText } from "@/lib/schema/client";
import { emailError } from "@/lib/schema/fields";

export function AddLecturerDialog({ open, onOpenChange, onCreated, existingEmails }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState(null);
  const [existingId, setExistingId] = useState(null);

  function reset() {
    setFullName("");
    setEmail("");
    setBusy(false);
    setFieldError(null);
    setExistingId(null);
  }

  function handleOpenChange(next) {
    if (!next) reset();
    onOpenChange(next);
  }

  function checkExisting(value) {
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      setExistingId(null);
      return null;
    }
    const match = existingEmails.find((e) => e.email === normalized);
    setExistingId(match?.id || null);
    return match?.id || null;
  }

  function onEmailChange(e) {
    const value = e.target.value;
    setEmail(value);
    checkExisting(value);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldError(null);

    const name = fullName.trim();
    const mail = email.trim();

    if (!name) return setFieldError({ full_name: "נדרש שם מלא" });
    if (!mail) return setFieldError({ email: "נדרש אימייל" });
    const mailError = emailError(mail);
    if (mailError) return setFieldError({ email: mailError });

    const existing = checkExisting(mail);
    if (existing) return;

    setBusy(true);
    try {
      const saved = unwrap(
        await adminSaveRecord({
          data: {
            entity: "Lecturer",
            data: { full_name: name, email: mail, lecturer_stage: "onboarding" },
          },
        })
      );
      toast.success("המרצה נוסף", { description: name });
      onCreated?.(saved.id);
      onOpenChange(false);
    } catch (err) {
      setFieldError({ _form: errorText(err) || "השמירה נכשלה — נסה שוב" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            הוספת מרצה
          </DialogTitle>
          <DialogDescription>
            יוצר כרטיס מרצה במאגר, המרצה יוכל להיכנס לאזור האישי לאחר התחברות עם כתובת האימייל
          </DialogDescription>
        </DialogHeader>

        {fieldError?._form && (
          <p role="alert" className="flex items-center gap-2 text-[13px] font-medium text-destructive">
            <AlertCircle className="h-4 w-4" />
            {fieldError._form}
          </p>
        )}

        {existingId ? (
          <div className="rounded-xl border border-border bg-accent/40 p-4">
            <p className="text-[14px] text-muted-foreground">כבר קיים כרטיס מרצה עם כתובת זו:</p>
            <Link
              to={`/lecturers/${existingId}`}
              onClick={() => onOpenChange(false)}
              className="mt-1 block text-[15px] font-semibold text-primary hover:underline"
            >
              פתיחת הכרטיס הקיים →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-lecturer-name">שם מלא</Label>
              <Input
                id="new-lecturer-name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFieldError((f) => (f ? { ...f, full_name: undefined } : f));
                }}
                aria-invalid={!!fieldError?.full_name}
                autoFocus
                disabled={busy}
              />
              {fieldError?.full_name && (
                <p role="alert" className="text-[12px] font-medium text-destructive">{fieldError.full_name}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-lecturer-email">אימייל</Label>
              <Input
                id="new-lecturer-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={onEmailChange}
                aria-invalid={!!fieldError?.email}
                placeholder="you@example.com"
                disabled={busy}
              />
              {fieldError?.email && (
                <p role="alert" className="text-[12px] font-medium text-destructive">{fieldError.email}</p>
              )}
            </div>
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {busy ? "שומר…" : "שמירה"}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default AddLecturerDialog;