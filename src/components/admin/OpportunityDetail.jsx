import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowRight, Send, Check, Users, Clock, MapPin, Calendar, Phone, User, Tag, CheckCircle2, X } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { LecturerCard } from "@/components/LecturerCard";
import { OPPORTUNITY_STATUSES, recommendLecturers, lecturerById, rankedLecturers } from "@/lib/sample-data";

export function OpportunityDetail({ opportunity }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(opportunity.status);
  const [invited, setInvited] = useState(() => new Set(opportunity.preferred || []));
  const [answers, setAnswers] = useState(() => {
    const m = {};
    (opportunity.preferred || []).forEach((id) => (m[id] = "ממתין"));
    return m;
  });
  const [chosen, setChosen] = useState(opportunity.lecturer || null);
  const [poolOpen, setPoolOpen] = useState(false);

  const recommended = useMemo(() => recommendLecturers(opportunity), [opportunity]);
  const invitedList = [...invited].map((id) => lecturerById(id)).filter(Boolean);

  const advanceTo = (s) => { setStatus(s); toast.success("הסטטוס עודכן: " + s); };

  const sendInvitations = () => {
    if (recommended.length === 0) return;
    const ids = recommended.map((l) => l.id);
    setInvited(new Set(ids));
    const m = {};
    ids.forEach((id) => (m[id] = "ממתין"));
    setAnswers(m);
    setStatus("ממתין לתשובות");
    toast.success("נשלחו זימוני זמינות ל־" + ids.length + " מרצים");
  };

  const chooseLecturer = (id) => {
    setChosen(id);
    setStatus("מרצה נבחר");
    const lec = lecturerById(id);
    toast.success("נבחר מרצה: " + lec.name);
  };

  const markDone = () => {
    setStatus("בוצעה");
    toast.success("ההרצאה סומנה כבוצעה");
  };

  if (!opportunity) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-muted-foreground">ההזמנה לא נמצאה</p>
        <button onClick={() => navigate({ to: "/dashboard" })} className="mt-4 text-primary">חזרה ללוח</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      {/* Header */}
      <button onClick={() => navigate({ to: "/dashboard" })} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowRight className="h-4 w-4" />
        חזרה ללוח
      </button>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-foreground">#{opportunity.id} · {opportunity.org}</h1>
            <StatusBadge status={status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{opportunity.contact} · {opportunity.topic}</p>
        </div>
        <div className="flex gap-2">
          {status === "חדשה" && (
            <button onClick={() => advanceTo("פרטים אושרו")} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
              <Check className="h-4 w-4" /> אישור פרטים
            </button>
          )}
          {status === "אושרה" && (
            <button onClick={markDone} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> סמן בוצעה
            </button>
          )}
        </div>
      </div>

      {/* Stepper */}
      <Stepper current={status} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="space-y-6 lg:col-span-2">
          {/* Client request */}
          <Card title="פניית הלקוח">
            <DetailRow icon={User} label="איש קשר" value={opportunity.contact} />
            <DetailRow icon={Tag} label="נושא" value={opportunity.topic} />
            <DetailRow icon={Users} label="קהל" value={opportunity.audience} />
            <DetailRow icon={Calendar} label="תאריך מבוקש" value={`${formatDate(opportunity.date)} · ${opportunity.time}`} />
            <DetailRow icon={Users} label="משתתפים" value={String(opportunity.participants)} />
            <DetailRow icon={Phone} label="מקור" value={opportunity.source} />
            {opportunity.fee != null && <DetailRow icon={Tag} label="מחיר ללקוח" value={"₪" + opportunity.fee.toLocaleString()} />}
          </Card>

          {/* Recommended */}
          <Card title="3 המומלצים" subtitle="מדורגים לפי כמות הרצאות שבוצעו + התאמת נושאים">
            <div className="space-y-3">
              {recommended.map((lec, i) => {
                const isInvited = invited.has(lec.id);
                const ans = answers[lec.id];
                const isChosen = chosen === lec.id;
                return (
                  <LecturerCard
                    key={lec.id}
                    lecturer={lec}
                    rank={i + 1}
                    selected={isChosen}
                    footer={
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {isInvited ? (
                          <AnswerPill status={ans} />
                        ) : (
                          <span className="text-xs text-muted-foreground">טרם נשלח זימון</span>
                        )}
                        <div className="flex gap-2">
                          {!isChosen && (
                            <button
                              onClick={() => chooseLecturer(lec.id)}
                              disabled={ans !== "אושר" && status !== "ממתין לתשובות" && status !== "פרטים אושרו"}
                              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
                            >
                              בחר מרצה
                            </button>
                          )}
                          {isChosen && <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700"><Check className="h-3.5 w-3.5" /> נבחר</span>}
                        </div>
                      </div>
                    }
                  />
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={sendInvitations}
                disabled={status === "חדשה"}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow disabled:opacity-40 disabled:shadow-none"
              >
                <Send className="h-4 w-4" />
                שיגור זימוני זמינות ל־3 המומלצים
              </button>
              <button
                onClick={() => setPoolOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <Users className="h-4 w-4" />
                פתח את המאגר המלא
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">הדירוג הוא המלצה בלבד — בחירת המרצה ידנית. הזמינות אינה סינון מקדים.</p>

            {poolOpen && (
              <div className="mt-4 rounded-lg border border-border bg-muted/30 p-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">מאגר מרצים — בחר מתוכו לשיגור זימון נוסף</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {rankedLecturers.map((lec, i) => (
                    <button
                      key={lec.id}
                      onClick={() => {
                        setInvited((prev) => new Set([...prev, lec.id]));
                        setAnswers((prev) => ({ ...prev, [lec.id]: "ממתין" }));
                        toast.success("נשלח זימון ל" + lec.name);
                      }}
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-start text-sm transition-colors hover:border-primary/40"
                    >
                      <span className="font-medium text-foreground">{lec.name}</span>
                      <span className="text-xs text-muted-foreground">{lec.lecturesDone} הרצאות</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Answers */}
          <Card title="אזור התשובות" subtitle="מתעדכן בזמן אמת">
            {invitedList.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">טרם נשלחו זימונים. שגר זימוני זמינות כדי לראות תשובות.</p>
            ) : (
              <div className="divide-y divide-border">
                {invitedList.map((lec) => (
                  <div key={lec.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-foreground">{lec.name}</div>
                      <div className="text-xs text-muted-foreground">{lec.topics.join(" · ")}</div>
                    </div>
                    <AnswerPill status={answers[lec.id]} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card title="לוח סטטוס">
            <ol className="space-y-2">
              {OPPORTUNITY_STATUSES.map((s) => {
                const done = OPPORTUNITY_STATUSES.indexOf(s) < OPPORTUNITY_STATUSES.indexOf(status);
                const active = s === status;
                return (
                  <li key={s} className="flex items-center gap-3">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${active ? "bg-primary text-primary-foreground" : done ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                      {done ? <Check className="h-3.5 w-3.5" /> : OPPORTUNITY_STATUSES.indexOf(s) + 1}
                    </span>
                    <span className={`text-sm ${active ? "font-semibold text-foreground" : done ? "text-foreground/70" : "text-muted-foreground"}`}>{s}</span>
                  </li>
                );
              })}
            </ol>
          </Card>

          {chosen && (
            <Card title="המרצה הנבחר">
              {(() => {
                const lec = lecturerById(chosen);
                return (
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{lec.name.charAt(0)}</div>
                    <div>
                      <div className="font-medium text-foreground">{lec.name}</div>
                      <div className="text-xs text-muted-foreground">{lec.topics.join(" · ")}</div>
                    </div>
                  </div>
                );
              })()}
            </Card>
          )}

          <Card title="פעולות">
            <div className="space-y-2">
              {status === "ממתין לתשובות" && (
                <button onClick={() => toast.info("תזכורת נשלחה למרצים שלא ענו")} className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent">
                  <Clock className="h-4 w-4" /> שלח תזכורת למרצים
                </button>
              )}
              {status === "מרצה נבחר" && (
                <button onClick={() => advanceTo("אושרה")} className="flex w-full items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
                  <Check className="h-4 w-4" /> אשר הזמנה
                </button>
              )}
              {status === "אושרה" && (
                <button onClick={markDone} className="flex w-full items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> סמן בוצעה
                </button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-2.5 last:border-0 last:pb-0">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function AnswerPill({ status }) {
  const map = {
    "ממתין": "bg-amber-50 text-amber-700 ring-amber-200",
    "אושר": "bg-emerald-50 text-emerald-700 ring-emerald-200",
    "נדחה": "bg-red-50 text-red-600 ring-red-200",
    "חלופה": "bg-blue-50 text-blue-700 ring-blue-200",
  };
  const cls = map[status] || map["ממתין"];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${cls}`}>{status || "ממתין"}</span>;
}

function Stepper({ current }) {
  const idx = OPPORTUNITY_STATUSES.indexOf(current);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {OPPORTUNITY_STATUSES.map((s, i) => (
        <div key={s} className="flex items-center gap-1">
          <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${i <= idx ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{s}</span>
          {i < OPPORTUNITY_STATUSES.length - 1 && <span className={`h-px w-4 ${i < idx ? "bg-primary" : "bg-border"}`} />}
        </div>
      ))}
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunityDetail;