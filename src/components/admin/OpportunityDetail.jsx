import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { ArrowRight, Send, Check, Users, Clock, MapPin, Calendar, Phone, User, Tag, CheckCircle2, Mail, ChevronLeft } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { LecturerCard } from "@/components/LecturerCard";
import { OPPORTUNITY_STATUSES, recommendLecturers, lecturerById, rankedLecturers } from "@/lib/sample-data";
import { STAGES, stageByStatus } from "@/lib/stages";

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
        <p className="text-[16px] text-muted-foreground">ההזמנה לא נמצאה</p>
        <button onClick={() => navigate({ to: "/dashboard" })} className="btn-secondary mt-4">חזרה ללוח</button>
      </div>
    );
  }

  const isPrimaryAction =
    status === "ממתין לתשובות" ? null :
    status === "חדשה" ? { label: "אישור פרטים", icon: Check, onClick: () => advanceTo("פרטים אושרו") } :
    status === "פרטים אושרו" ? { label: "שיגור זימונים", icon: Send, onClick: sendInvitations } :
    status === "מרצה נבחר" ? { label: "אישור הזמנה", icon: Check, onClick: () => advanceTo("אושרה") } :
    status === "אושרה" ? { label: "סימון בוצעה", icon: CheckCircle2, onClick: markDone } :
    null;

  return (
    <PageShell>
      {/* Back link */}
      <button onClick={() => navigate({ to: "/dashboard" })} className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowRight className="h-4 w-4" />
        חזרה ללוח
      </button>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-bold text-foreground">#{opportunity.id} · {opportunity.org}</h1>
            <StatusBadge status={status} />
          </div>
          <p className="mt-1.5 text-[16px] text-muted-foreground">{opportunity.contact} · {opportunity.topic}</p>
        </div>
        {isPrimaryAction && (
          <button onClick={isPrimaryAction.onClick} className="btn-primary">
            <isPrimaryAction.icon className="h-4 w-4" />
            {isPrimaryAction.label}
          </button>
        )}
      </div>

      {/* Stepper */}
      <Stepper current={status} />

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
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
            <div className="space-y-4">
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
                          <span className="text-[14px] text-muted-foreground">טרם נשלח זימון</span>
                        )}
                        <div className="flex gap-2">
                          {!isChosen && (
                            <button
                              onClick={() => chooseLecturer(lec.id)}
                              disabled={ans !== "אושר" && status !== "ממתין לתשובות" && status !== "פרטים אושרו"}
                              className="btn-secondary"
                              style={{ height: 36, fontSize: 14 }}
                            >
                              בחירת מרצה
                            </button>
                          )}
                          {isChosen && (
                            <span className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[14px] font-semibold" style={{ color: "hsl(168 81% 23%)", background: "hsl(163 43% 92%)" }}>
                              <Check className="h-4 w-4" /> נבחר
                            </span>
                          )}
                        </div>
                      </div>
                    }
                  />
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={sendInvitations} disabled={status === "חדשה"} className="btn-primary">
                <Send className="h-4 w-4" />
                שיגור זימוני זמינות ל־3 המומלצים
              </button>
              <button onClick={() => setPoolOpen((v) => !v)} className="btn-ghost">
                <Users className="h-4 w-4" />
                פתח את המאגר המלא
              </button>
            </div>
            <p className="mt-3 text-[14px] text-muted-foreground">הדירוג הוא המלצה בלבד — בחירת המרצה ידנית. הזמינות אינה סינון מקדים.</p>

            {poolOpen && (
              <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4">
                <p className="mb-3 text-[14px] font-semibold text-muted-foreground">מאגר מרצים — בחר מתוכו לשיגור זימון נוסף</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {rankedLecturers.map((lec) => (
                    <button
                      key={lec.id}
                      onClick={() => {
                        setInvited((prev) => new Set([...prev, lec.id]));
                        setAnswers((prev) => ({ ...prev, [lec.id]: "ממתין" }));
                        toast.success("נשלח זימון ל" + lec.name);
                      }}
                      className="flex items-center justify-between rounded-[10px] border border-border bg-card px-3 py-2.5 text-right text-[15px] transition-colors hover:border-primary/40"
                    >
                      <span className="font-semibold text-foreground">{lec.name}</span>
                      <span className="text-[13px] text-muted-foreground">{lec.lecturesDone} הרצאות</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Answers */}
          <Card title="אזור התשובות" subtitle="מתעדכן בזמן אמת">
            {invitedList.length === 0 ? (
              <p className="py-8 text-center text-[15px] text-muted-foreground">טרם נשלחו זימונים. שגר זימוני זמינות כדי לראות תשובות.</p>
            ) : (
              <div className="divide-y divide-border">
                {invitedList.map((lec) => (
                  <div key={lec.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-[16px] font-semibold text-foreground">{lec.name}</div>
                      <div className="text-[14px] text-muted-foreground">{lec.topics.join(" · ")}</div>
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
            <ol className="space-y-3">
              {OPPORTUNITY_STATUSES.map((s) => {
                const done = OPPORTUNITY_STATUSES.indexOf(s) < OPPORTUNITY_STATUSES.indexOf(status);
                const active = s === status;
                return (
                  <li key={s} className="flex items-center gap-3">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold ${active ? "bg-primary text-primary-foreground" : done ? "text-white" : "bg-muted text-muted-foreground"}`}
                      style={done && !active ? { background: "hsl(168 81% 30%)" } : {}}
                    >
                      {done ? <Check className="h-4 w-4" /> : OPPORTUNITY_STATUSES.indexOf(s) + 1}
                    </span>
                    <span className={`text-[15px] ${active ? "font-bold text-foreground" : done ? "font-medium text-foreground" : "text-muted-foreground"}`}>{s}</span>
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
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[16px] font-bold text-accent-foreground">{lec.name.charAt(0)}</div>
                    <div>
                      <div className="text-[16px] font-semibold text-foreground">{lec.name}</div>
                      <div className="text-[14px] text-muted-foreground">{lec.topics.join(" · ")}</div>
                    </div>
                  </div>
                );
              })()}
            </Card>
          )}

          <Card title="פעולות נוספות">
            <div className="space-y-2.5">
              {status === "ממתין לתשובות" && (
                <>
                  <button onClick={() => toast.info("תזכורת נשלחה למרצים שלא ענו")} className="btn-ghost w-full">
                    <Clock className="h-4 w-4" /> שליחת תזכורת
                  </button>
                  <button onClick={() => toast.info("תקשורת עם הלקוח נפתחה")} className="btn-ghost w-full">
                    <Mail className="h-4 w-4" /> חזרה ללקוח
                  </button>
                </>
              )}
              {status === "מרצה נבחר" && (
                <button onClick={() => advanceTo("אושרה")} className="btn-primary w-full">
                  <Check className="h-4 w-4" /> אישור הזמנה
                </button>
              )}
              {status === "אושרה" && (
                <button onClick={markDone} className="btn-primary w-full">
                  <CheckCircle2 className="h-4 w-4" /> סימון בוצעה
                </button>
              )}
              {status === "חדשה" && (
                <button onClick={() => advanceTo("פרטים אושרו")} className="btn-primary w-full">
                  <Check className="h-4 w-4" /> אישור פרטים
                </button>
              )}
              {status === "פרטים אושרו" && (
                <button onClick={sendInvitations} className="btn-primary w-full">
                  <Send className="h-4 w-4" /> שיגור זימונים
                </button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-[20px] font-bold text-foreground">{title}</h2>
      {subtitle && <p className="mt-0.5 text-[14px] text-muted-foreground">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-3 last:border-0 last:pb-0">
      <span className="flex items-center gap-2 text-[15px] text-muted-foreground">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="text-[16px] font-semibold text-foreground">{value}</span>
    </div>
  );
}

function AnswerPill({ status }) {
  const map = {
    "ממתין": { fg: "36 100% 27%", bg: "41 91% 91%" },
    "אושר": { fg: "168 81% 23%", bg: "163 43% 92%" },
    "נדחה": { fg: "11 74% 40%", bg: "13 88% 94%" },
    "חלופה": { fg: "212 69% 39%", bg: "213 69% 94%" },
  };
  const s = map[status] || map["ממתין"];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 font-semibold text-[13px] whitespace-nowrap"
      style={{ height: 24, color: `hsl(${s.fg})`, background: `hsl(${s.bg})` }}
    >
      {status || "ממתין"}
    </span>
  );
}

function Stepper({ current }) {
  const idx = OPPORTUNITY_STATUSES.indexOf(current);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {STAGES.map((stage, i) => {
        const active = i <= idx;
        return (
          <div key={stage.num} className="flex items-center gap-1">
            <span
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 font-semibold text-[14px] transition-colors"
              style={{
                height: 32,
                color: active ? `hsl(${stage.fg})` : "hsl(var(--muted-foreground))",
                background: active ? `hsl(${stage.bg})` : "hsl(var(--muted))",
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full text-[13px] font-bold"
                style={{
                  background: active ? `hsl(${stage.fg})` : "hsl(var(--muted-foreground))",
                  color: "#fff",
                }}
              >
                {stage.num}
              </span>
              {stage.label}
            </span>
            {i < STAGES.length - 1 && <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
          </div>
        );
      })}
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunityDetail;