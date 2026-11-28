import { useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Calendar, MapPin, Users, Wallet, Star, Sparkles } from "lucide-react";
import { myAvailabilityRequests, myUpcomingLectures, currentLecturer } from "@/lib/sample-data";

export function LecturerHome() {
  const [requests, setRequests] = useState(myAvailabilityRequests);

  const respond = (id, answer) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    if (answer === "זמין") toast.success("תודה! עדכנת שאתה זמין — ניר יחזור אליך לאישור.");
    else if (answer === "לא זמין") toast.info("נשמח לשתף אותך בהזדמנויות הבאות 🙏");
    else toast.success("הצעת החלופה נשלחה לניר — תודה!");
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">היי {currentLecturer.name.replace("ד״ר ", "")} 👋</h1>
        <p className="mt-1 text-sm text-muted-foreground">יש לך {requests.length} פניות זמינות שממתינות לתשובתך</p>
      </div>

      {/* Availability requests */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">פניות זמינות פתוחות</h2>
        {requests.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <Sparkles className="mx-auto mb-2 h-6 w-6 text-primary" />
            <p className="text-sm text-foreground">אין פניות חדשות כרגע</p>
            <p className="mt-1 text-xs text-muted-foreground">כשתגיע הרצאה שיכולה להתאים לך — נשמח לדעת.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <RequestCard key={r.id} request={r} onRespond={(a) => respond(r.id, a)} />
            ))}
          </div>
        )}
      </section>

      {/* Upcoming */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">הרצאות שאושרו לך ומתקרבות</h2>
        <div className="space-y-2">
          {myUpcomingLectures.map((u) => (
            <div key={u.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-sm">
              <div>
                <div className="font-medium text-foreground">{u.topic}</div>
                <div className="text-xs text-muted-foreground">{u.org}</div>
              </div>
              <div className="text-start text-xs text-muted-foreground">
                <div>{formatDate(u.date)} · {u.time}</div>
                <div>{u.location} · {u.participants} משתתפים</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Profile */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">הפרופיל שלי</h2>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-lg font-semibold text-primary">{currentLecturer.name.charAt(0)}</div>
            <div>
              <div className="font-semibold text-foreground">{currentLecturer.name}</div>
              <div className="text-xs text-muted-foreground">{currentLecturer.stage}</div>
            </div>
            <div className="mr-auto flex items-center gap-1 text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-medium text-foreground">{currentLecturer.rating}</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {currentLecturer.topics.map((t) => (
              <span key={t} className="rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">{t}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function RequestCard({ request, onRespond }) {
  const [showAlt, setShowAlt] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-foreground">{request.topic}</div>
          <div className="text-sm text-muted-foreground">{request.org}</div>
        </div>
        <div className="text-start text-sm">
          <div className="flex items-center gap-1.5 text-foreground"><Calendar className="h-4 w-4 text-primary" /> {formatDate(request.date)} · {request.time}</div>
          <div className="mt-1 flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4" /> {request.location}</div>
          <div className="mt-1 flex items-center gap-1.5 text-muted-foreground"><Users className="h-4 w-4" /> {request.participants} משתתפים</div>
          <div className="mt-1 flex items-center gap-1.5 text-muted-foreground"><Wallet className="h-4 w-4" /> שכר: ₪{request.fee.toLocaleString()}</div>
        </div>
      </div>

      <p className="mt-3 text-sm text-foreground/80">היי, יש הרצאה שיכולה להתאים לך! נשמח לדעת אם המועד מתאים.</p>

      {!showAlt ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => onRespond("זמין")} className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            <Check className="h-4 w-4" /> זמין
          </button>
          <button onClick={() => onRespond("לא זמין")} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent">
            <X className="h-4 w-4" /> לא זמין
          </button>
          <button onClick={() => setShowAlt(true)} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent">
            <Clock className="h-4 w-4" /> אציע חלופה
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-border bg-muted/30 p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">הצע תאריך או שעה חלופיים</p>
          <div className="flex flex-wrap gap-2">
            <input type="date" className="rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
            <input type="time" className="rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
            <button onClick={() => onRespond("חלופה")} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">שלח הצעה</button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default LecturerHome;