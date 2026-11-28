import { useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Calendar, MapPin, Users, Wallet, Star, Sparkles, MessageCircle } from "lucide-react";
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
    <div className="mx-auto max-w-2xl px-6 py-8">
      {/* Greeting */}
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-foreground">היי {currentLecturer.name.replace("ד״ר ", "")} 👋</h1>
        <p className="mt-1.5 text-[17px] text-muted-foreground">
          יש לך {requests.length} פניות זמינות שממתינות לתשובתך
        </p>
      </div>

      {/* Availability requests */}
      <section className="mb-10">
        <h2 className="mb-4 text-[20px] font-bold text-foreground">פניות זמינות פתוחות</h2>
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <Sparkles className="mx-auto mb-3 h-8 w-8 text-primary" />
            <p className="text-[17px] font-semibold text-foreground">אין פניות חדשות כרגע</p>
            <p className="mt-1 text-[15px] text-muted-foreground">כשתגיע הרצאה שיכולה להתאים לך — נשמח לדעת.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {requests.map((r) => (
              <RequestCard key={r.id} request={r} onRespond={(a) => respond(r.id, a)} />
            ))}
          </div>
        )}
      </section>

      {/* Upcoming */}
      <section className="mb-10">
        <h2 className="mb-4 text-[20px] font-bold text-foreground">הרצאות שאושרו לך ומתקרבות</h2>
        <div className="space-y-3">
          {myUpcomingLectures.map((u) => (
            <div key={u.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[17px] font-bold text-foreground">{u.topic}</div>
                  <div className="mt-0.5 text-[15px] text-muted-foreground">{u.org}</div>
                </div>
                <div className="text-left text-[15px] text-muted-foreground">
                  <div className="flex items-center gap-1.5 justify-end"><Calendar className="h-4 w-4" /> {formatDate(u.date)} · {u.time}</div>
                  <div className="mt-1 flex items-center gap-1.5 justify-end"><MapPin className="h-4 w-4" /> {u.location}</div>
                  <div className="mt-1 flex items-center gap-1.5 justify-end"><Users className="h-4 w-4" /> {u.participants} משתתפים</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Profile */}
      <section>
        <h2 className="mb-4 text-[20px] font-bold text-foreground">הפרופיל שלי</h2>
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-xl font-bold text-accent-foreground">{currentLecturer.name.charAt(0)}</div>
            <div className="flex-1">
              <div className="text-[18px] font-bold text-foreground">{currentLecturer.name}</div>
              <div className="text-[15px] text-muted-foreground">{currentLecturer.stage}</div>
            </div>
            <div className="flex items-center gap-1.5 text-[16px]">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-foreground">{currentLecturer.rating}</span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {currentLecturer.topics.map((t) => (
              <span key={t} className="rounded-full bg-accent px-3 py-1 text-[14px] font-medium text-accent-foreground">{t}</span>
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
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[18px] font-bold text-foreground">{request.topic}</div>
          <div className="mt-0.5 text-[16px] text-muted-foreground">{request.org}</div>
        </div>
      </div>

      <div className="mt-4 space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-[15px]">
        <div className="flex items-center gap-2 text-foreground"><Calendar className="h-4 w-4 text-primary" /> {formatDate(request.date)} · {request.time}</div>
        <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" /> {request.location}</div>
        <div className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" /> {request.participants} משתתפים</div>
        <div className="flex items-center gap-2 text-muted-foreground"><Wallet className="h-4 w-4" /> שכר: ₪{request.fee.toLocaleString()}</div>
      </div>

      <p className="mt-4 text-[17px] leading-relaxed text-foreground">היי, יש הרצאה שיכולה להתאים לך! נשמח לדעת אם המועד מתאים.</p>

      {!showAlt ? (
        <div className="mt-5 space-y-2.5">
          <button onClick={() => onRespond("זמין")} className="btn-lecturer" style={{ background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }}>
            <Check className="h-5 w-5" /> זמין
          </button>
          <div className="flex gap-2.5">
            <button onClick={() => onRespond("לא זמין")} className="btn-lecturer" style={{ height: 52, background: "hsl(var(--card))", border: "1.5px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}>
              <X className="h-5 w-5" /> לא זמין
            </button>
            <button onClick={() => setShowAlt(true)} className="btn-lecturer" style={{ height: 52, background: "hsl(var(--card))", border: "1.5px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}>
              <Clock className="h-5 w-5" /> אציע חלופה
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
          <p className="mb-3 text-[15px] font-semibold text-muted-foreground">הצע תאריך או שעה חלופיים</p>
          <div className="flex flex-wrap gap-2">
            <input type="date" className="rounded-[10px] border border-border bg-card px-3 py-2.5 text-[16px] outline-none focus:border-primary" />
            <input type="time" className="rounded-[10px] border border-border bg-card px-3 py-2.5 text-[16px] outline-none focus:border-primary" />
          </div>
          <button onClick={() => onRespond("חלופה")} className="btn-lecturer mt-3" style={{ background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }}>
            <MessageCircle className="h-5 w-5" /> שלח הצעה
          </button>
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