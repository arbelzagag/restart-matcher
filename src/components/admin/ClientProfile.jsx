import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, User, Tag, Users, Calendar, Clock, MapPin, Phone, Mail, Building2, CheckCircle2, ChevronLeft } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { STAGES, stageByStatus } from "@/lib/stages";
import { lecturerById, recommendLecturers } from "@/lib/sample-data";
import { OPPORTUNITY_STATUSES } from "@/lib/sample-data";

export function ClientProfile({ opportunity: o }) {
  const navigate = useNavigate();

  if (!o) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-[16px] text-muted-foreground">ההזמנה לא נמצאה</p>
        <button onClick={() => navigate({ to: "/dashboard" })} className="btn-secondary mt-4">חזרה ללוח</button>
      </div>
    );
  }

  const stage = stageByStatus(o.status);
  const assigned = o.lecturer ? lecturerById(o.lecturer) : null;
  const recommended = recommendLecturers(o);

  return (
    <div className="mx-auto max-w-[1100px] px-8 py-8">
      {/* Back link */}
      <button
        onClick={() => navigate({ to: "/dashboard" })}
        className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" />
        חזרה ללוח
      </button>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-bold text-foreground">#{o.id} · {o.org}</h1>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-1.5 text-[16px] text-muted-foreground">{o.contact} · {o.topic}</p>
        </div>
      </div>

      {/* Stepper */}
      <Stepper current={o.status} />

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Main — client + order details */}
        <div className="space-y-6 lg:col-span-2">
          <Card title="פרטי הלקוח" icon={Building2}>
            <DetailRow icon={User} label="איש קשר" value={o.contact} />
            <DetailRow icon={Building2} label="ארגון" value={o.org} />
            <DetailRow icon={Tag} label="נושא ההרצאה" value={o.topic} />
            <DetailRow icon={Users} label="קהל יעד" value={o.audience} />
            <DetailRow icon={Phone} label="מקור הפנייה" value={o.source} />
          </Card>

          <Card title="פרטי ההזמנה" icon={Calendar}>
            <DetailRow icon={Calendar} label="תאריך מבוקש" value={formatDate(o.date)} />
            <DetailRow icon={Clock} label="שעה" value={o.time} />
            <DetailRow icon={Users} label="מספר משתתפים" value={String(o.participants)} />
            {o.fee != null && <DetailRow icon={Tag} label="מחיר ללקוח" value={"₪" + o.fee.toLocaleString()} />}
            {o.executionDate && <DetailRow icon={CheckCircle2} label="תאריך ביצוע" value={formatDate(o.executionDate)} />}
            {o.paymentStatus && <DetailRow icon={CheckCircle2} label="סטטוס תשלום" value={o.paymentStatus} />}
          </Card>

          {/* Recommended lecturers */}
          <Card title="מרצים מומלצים" subtitle="מדורגים לפי כמות הרצאות שבוצעו + התאמת נושאים" icon={Users}>
            <div className="space-y-2.5">
              {recommended.map((lec, i) => (
                <div key={lec.id} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[14px] font-bold text-accent-foreground">
                      {i + 1}
                    </span>
                    <div>
                      <div className="text-[16px] font-semibold text-foreground">{lec.name}</div>
                      <div className="text-[13px] text-muted-foreground">{lec.topics.join(" · ")}</div>
                    </div>
                  </div>
                  <div className="text-left">
                    <div className="text-[15px] font-semibold text-foreground">{lec.lecturesDone} הרצאות</div>
                    <div className="text-[13px] text-muted-foreground">⭐ {lec.rating}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status timeline */}
          <Card title="שלבי התיק" icon={CheckCircle2}>
            <ol className="space-y-3">
              {OPPORTUNITY_STATUSES.map((s) => {
                const done = OPPORTUNITY_STATUSES.indexOf(s) < OPPORTUNITY_STATUSES.indexOf(o.status);
                const active = s === o.status;
                return (
                  <li key={s} className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold ${active ? "bg-primary text-primary-foreground" : done ? "text-white" : "bg-muted text-muted-foreground"}`}
                      style={done && !active ? { background: "hsl(168 81% 30%)" } : {}}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : OPPORTUNITY_STATUSES.indexOf(s) + 1}
                    </span>
                    <span className={`text-[15px] ${active ? "font-bold text-foreground" : done ? "font-medium text-foreground" : "text-muted-foreground"}`}>{s}</span>
                  </li>
                );
              })}
            </ol>
          </Card>

          {/* Assigned lecturer */}
          {assigned && (
            <Card title="המרצה שנבחר" icon={User}>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[16px] font-bold text-accent-foreground">
                  {assigned.name.charAt(0)}
                </div>
                <div>
                  <div className="text-[16px] font-semibold text-foreground">{assigned.name}</div>
                  <div className="text-[14px] text-muted-foreground">{assigned.topics.join(" · ")}</div>
                  <div className="text-[13px] text-muted-foreground">{assigned.phone} · {assigned.email}</div>
                </div>
              </div>
            </Card>
          )}

          {/* Call notes */}
          {o.callNotes && (
            <Card title="תיעוד שיחות" icon={Mail}>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground">{o.callNotes}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Card({ title, subtitle, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-5 w-5 text-primary" />}
        <h2 className="text-[20px] font-bold text-foreground">{title}</h2>
      </div>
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

export default ClientProfile;