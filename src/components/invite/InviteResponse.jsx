import { useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Calendar, MapPin, Users, Wallet, CheckCircle2 } from "lucide-react";
import { RestartLogo } from "@/components/RestartLogo";

export function InviteResponse({ token }) {
  // token format: "<lecturerId>-<opportunityId>" — בשלב החיבור יאומת מול Monday.
  const [done, setDone] = useState(null);

  // נתוני הדוגמה לפי הטוקן (בפועל ייטענו משרת לפי הטוקן).
  const request = {
    org: "עיריית רעננה",
    topic: "מודעות ושינוי חברתי",
    date: "2026-12-24",
    time: "10:00",
    location: "רעננה",
    participants: 60,
    fee: 4000,
  };

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6" dir="rtl">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-primary" />
          <h1 className="text-xl font-semibold text-foreground">תודה רבה!</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {done === "זמין" && "עדכנת שאתה זמין. ניר יחזור אליך לאישור סופי פרטים."}
            {done === "לא זמין" && "אין בעיה — נשמח לשתף אותך בהזדמנויות הבאות."}
            {done === "חלופה" && "הצעת החלופה נשלחה לניר. תודה!"}
          </p>
          <p className="mt-4 text-xs text-muted-foreground">אפשר לסגור את הדף.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6" dir="rtl">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex justify-center">
          <RestartLogo />
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4">
            <h1 className="text-lg font-semibold text-foreground">היי! יש הרצאה שיכולה להתאים לך</h1>
            <p className="mt-1 text-sm text-muted-foreground">נשמח לדעת אם המועד מתאים.</p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <Row icon={Calendar} label="תאריך" value={`${formatDate(request.date)} · ${request.time}`} />
            <Row icon={MapPin} label="מיקום" value={request.location} />
            <Row icon={Users} label="משתתפים" value={String(request.participants)} />
            <Row icon={Wallet} label="שכר" value={"₪" + request.fee.toLocaleString()} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => { setDone("זמין"); toast.success("תודה!"); }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
              <Check className="h-4 w-4" /> זמין
            </button>
            <button onClick={() => { setDone("לא זמין"); }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent">
              <X className="h-4 w-4" /> לא זמין
            </button>
            <button onClick={() => { setDone("חלופה"); }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent">
              <Clock className="h-4 w-4" /> אציע חלופה
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="h-4 w-4" /> {label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default InviteResponse;