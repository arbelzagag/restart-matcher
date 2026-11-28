import { useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Calendar, MapPin, Users, Wallet, CheckCircle2 } from "lucide-react";
import { RestartLogo } from "@/components/RestartLogo";

export function InviteResponse({ token }) {
  const [done, setDone] = useState(null);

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
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-10 text-center">
          <CheckCircle2 className="mx-auto mb-5 h-16 w-16 text-primary" />
          <h1 className="text-[24px] font-bold text-foreground">תודה רבה!</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
            {done === "זמין" && "עדכנת שאתה זמין. ניר יחזור אליך לאישור סופי פרטים."}
            {done === "לא זמין" && "אין בעיה — נשמח לשתף אותך בהזדמנויות הבאות."}
            {done === "חלופה" && "הצעת החלופה נשלחה לניר. תודה!"}
          </p>
          <p className="mt-6 text-[14px] text-muted-foreground">אפשר לסגור את הדף.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6" dir="rtl">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex justify-center">
          <RestartLogo />
        </div>
        <div className="rounded-2xl border border-border bg-card p-8">
          <div className="mb-6">
            <h1 className="text-[22px] font-bold text-foreground">היי! יש הרצאה שיכולה להתאים לך</h1>
            <p className="mt-1.5 text-[17px] text-muted-foreground">נשמח לדעת אם המועד מתאים.</p>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-5">
            <Row icon={Calendar} label="תאריך" value={`${formatDate(request.date)} · ${request.time}`} />
            <Row icon={MapPin} label="מיקום" value={request.location} />
            <Row icon={Users} label="משתתפים" value={String(request.participants)} />
            <Row icon={Wallet} label="שכר" value={"₪" + request.fee.toLocaleString()} />
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => { setDone("זמין"); toast.success("תודה!"); }}
              className="btn-lecturer"
              style={{ background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }}
            >
              <Check className="h-5 w-5" /> זמין
            </button>
            <div className="flex gap-3">
              <button
                onClick={() => { setDone("לא זמין"); }}
                className="btn-lecturer"
                style={{ height: 52, background: "hsl(var(--card))", border: "1.5px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
              >
                <X className="h-5 w-5" /> לא זמין
              </button>
              <button
                onClick={() => { setDone("חלופה"); }}
                className="btn-lecturer"
                style={{ height: 52, background: "hsl(var(--card))", border: "1.5px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
              >
                <Clock className="h-5 w-5" /> אציע חלופה
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-[15px] text-muted-foreground"><Icon className="h-4 w-4" /> {label}</span>
      <span className="text-[16px] font-semibold text-foreground">{value}</span>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default InviteResponse;