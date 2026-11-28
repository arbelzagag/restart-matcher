import { useState, useMemo } from "react";
import {
  Send, Users, CheckCircle2, Clock, X, UserCheck, ChevronDown, ChevronUp, Mail, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { lecturers, lecturerById, recommendLecturers } from "@/lib/sample-data";

// ניהול מרצים מלא: המלצות, בחירה ידנית מהמאגר, שליחת זימונים, מעקב תשובות, בחירת מרצה.
export function ProfileLecturers({ opportunity, onUpdate }) {
  const responses = useMemo(() => buildResponses(opportunity), [opportunity]);
  const approved = responses.filter((r) => r.status === "approved");
  const pending = responses.filter((r) => r.status === "pending");
  const declined = responses.filter((r) => r.status === "declined");
  const [showPool, setShowPool] = useState(false);
  const [poolSelection, setPoolSelection] = useState([]);
  const [selectedLecturer, setSelectedLecturer] = useState(opportunity.lecturer || "");

  const recommended = recommendLecturers(opportunity);
  const invitedIds = new Set(responses.map((r) => r.lecturerId));

  const addToPool = (id) => {
    if (!poolSelection.includes(id)) setPoolSelection((p) => [...p, id]);
  };

  const removeFromPool = (id) => {
    setPoolSelection((p) => p.filter((x) => x !== id));
  };

  const handleSendInvitations = () => {
    if (poolSelection.length === 0) {
      toast.error("בחר לפחות מרצה אחד לזימון");
      return;
    }
    // מסמן את המרצים הנבחרים כ"מוזמנים — ממתינים לתשובה".
    const newInvited = [
      ...(opportunity.invited || []),
      ...poolSelection
        .filter((id) => !invitedIds.has(id))
        .map((id) => ({ lecturerId: id, status: "pending" })),
    ];
    onUpdate({ invited: newInvited, status: opportunity.status === "פרטים אושרו" ? "ממתין לתשובות" : opportunity.status });
    setPoolSelection([]);
    toast.success(`${poolSelection.length} זימונים נרשמו כ"ממתינים לתשובה"`);
    toast.error("שליחת אימייל בפועל דורשת מיזוג הסניף לענף הראשי");
  };

  const setResponse = (lecturerId, status) => {
    const current = opportunity.invited || responses;
    const updated = current.map((r) =>
      r.lecturerId === lecturerId ? { ...r, status } : r
    );
    onUpdate({ invited: updated });
  };

  const handleSendReminder = () => {
    toast.success(`תזכורת תישלח ל-${pending.length} מרצים`);
    toast.error("שליחת אימייל דורשת מיזוג הסניף לענף הראשי");
  };

  const handleConfirmLecturer = () => {
    if (!selectedLecturer) {
      toast.error("בחר מרצה מתוך המאשרים");
      return;
    }
    onUpdate({ lecturer: selectedLecturer, status: "מרצה נבחר" });
    toast.success("המרצה נבחר והתיק עבר לשלב אישור הזמנה");
  };

  const assignedLecturer = opportunity.lecturer ? lecturerById(opportunity.lecturer) : null;

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-primary" />
        <h2 className="text-[20px] font-bold text-foreground">ניהול מרצים</h2>
      </div>

      {/* המרצה שנבחר */}
      {assignedLecturer && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50/60 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-[16px] font-bold text-green-700">
            {assignedLecturer.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="text-[16px] font-bold text-foreground">{assignedLecturer.name}</div>
            <div className="text-[14px] text-muted-foreground">{assignedLecturer.topics.join(" · ")}</div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3 py-1 text-[13px] font-semibold text-white">
            <CheckCircle2 className="h-3.5 w-3.5" /> נבחר
          </span>
        </div>
      )}

      {/* מרצים מומלצים */}
      <div className="mt-5">
        <h3 className="text-[15px] font-bold text-foreground">מרצים מומלצים</h3>
        <p className="text-[13px] text-muted-foreground">מדורגים לפי התאמת נושאים וכמות הרצאות</p>
        <div className="mt-3 space-y-2">
          {recommended.map((lec, i) => {
            const isInvited = invitedIds.has(lec.id);
            return (
              <div key={lec.id} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-accent-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold text-foreground">{lec.name}</div>
                    <div className="text-[13px] text-muted-foreground">{lec.topics.join(" · ")}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-left">
                    <div className="text-[14px] font-semibold text-foreground">{lec.lecturesDone} הרצאות</div>
                    <div className="text-[13px] text-muted-foreground">⭐ {lec.rating}</div>
                  </div>
                  {isInvited ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-accent-foreground">
                      הוזמן
                    </span>
                  ) : (
                    <button onClick={() => addToPool(lec.id)} className="btn-ghost" style={{ height: 32, fontSize: 13, padding: "0 0.75rem" }}>
                      הוסף לזימון
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* בחירה ידנית ממאגר המרצים */}
      <div className="mt-5">
        <button
          onClick={() => setShowPool((s) => !s)}
          className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-right transition-colors hover:bg-accent/40"
        >
          <span className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
            <Users className="h-4 w-4 text-primary" />
            בחירה ידנית ממאגר המרצים
          </span>
          {showPool ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showPool && (
          <div className="mt-2 space-y-2">
            {lecturers.map((l) => {
              const isSelected = poolSelection.includes(l.id);
              const isInvited = invitedIds.has(l.id);
              return (
                <label
                  key={l.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-accent/40"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={isInvited}
                    onChange={(e) => (e.target.checked ? addToPool(l.id) : removeFromPool(l.id))}
                    className="h-4 w-4 accent-primary"
                  />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold text-foreground">
                      {l.name}
                      {isInvited && <span className="mr-2 text-[12px] font-medium text-muted-foreground">(כבר הוזמן)</span>}
                    </div>
                    <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")} · {l.lecturesDone} הרצאות</div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* שליחת זימונים */}
      {poolSelection.length > 0 && (
        <div className="mt-4 rounded-xl bg-accent/50 p-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-accent-foreground">
            <Mail className="h-4 w-4" />
            {poolSelection.length} מרצים נבחרו לזימון
          </div>
          <button onClick={handleSendInvitations} className="btn-primary mt-3 w-full">
            <Send className="h-4 w-4" /> שליחת זימונים
          </button>
        </div>
      )}

      {/* סטטוס תשובות */}
      {responses.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-foreground">סטטוס תשובות מרצים</h3>
            <div className="flex gap-3 text-[13px]">
              <span className="font-semibold text-green-700">{approved.length} אישרו</span>
              <span className="font-semibold text-muted-foreground">{pending.length} ממתינים</span>
              {declined.length > 0 && <span className="font-semibold text-red-600">{declined.length} דחו</span>}
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {responses.map((r) => {
              const l = lecturerById(r.lecturerId);
              if (!l) return null;
              const cfg = STATUS_CFG[r.status];
              return (
                <div key={r.lecturerId} className={`rounded-xl border p-3 ${cfg.cls}`}>
                  <div className="flex items-center gap-3">
                    <cfg.Icon className={`h-5 w-5 ${cfg.color}`} />
                    <div className="flex-1">
                      <div className="text-[15px] font-semibold text-foreground">{l.name}</div>
                      <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                    </div>
                    <span className={`text-[13px] font-semibold ${cfg.textColor}`}>{cfg.label}</span>
                  </div>
                  {/* כפתורי עדכון ידני של תשובה */}
                  <div className="mt-2 flex gap-2 pr-8">
                    <button
                      onClick={() => setResponse(r.lecturerId, "approved")}
                      className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        r.status === "approved" ? "bg-green-600 text-white" : "bg-green-100 text-green-700 hover:bg-green-200"
                      }`}
                    >
                      סמן כאישר
                    </button>
                    <button
                      onClick={() => setResponse(r.lecturerId, "declined")}
                      className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        r.status === "declined" ? "bg-red-600 text-white" : "bg-red-100 text-red-700 hover:bg-red-200"
                      }`}
                    >
                      סמן כדחה
                    </button>
                    <button
                      onClick={() => setResponse(r.lecturerId, "pending")}
                      className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        r.status === "pending" ? "bg-muted-foreground text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
                      }`}
                    >
                      טרם ענה
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* תזכורת לממתינים */}
          {pending.length > 0 && approved.length === 0 && (
            <button onClick={handleSendReminder} className="btn-ghost mt-3 w-full">
              <Clock className="h-4 w-4" /> שליחת תזכורת ל-{pending.length} מרצים שטרם ענו
            </button>
          )}
        </div>
      )}

      {/* בחירת מרצה מתוך המאשרים */}
      {approved.length > 0 && !assignedLecturer && (
        <div className="mt-5 rounded-xl border border-primary/30 bg-accent/30 p-4">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-foreground">
            <UserCheck className="h-4 w-4 text-primary" />
            בחירת מרצה מתוך המאשרים
          </h3>
          <div className="mt-3 space-y-2">
            {approved.map((r) => {
              const l = lecturerById(r.lecturerId);
              return (
                <label
                  key={r.lecturerId}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-accent/40"
                >
                  <input
                    type="radio"
                    name="select-lecturer"
                    checked={selectedLecturer === r.lecturerId}
                    onChange={() => setSelectedLecturer(r.lecturerId)}
                    className="h-4 w-4 accent-primary"
                  />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold text-foreground">{l.name}</div>
                    <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")} · {l.phone}</div>
                  </div>
                </label>
              );
            })}
          </div>
          <button onClick={handleConfirmLecturer} disabled={!selectedLecturer} className="btn-primary mt-3 w-full">
            <UserCheck className="h-4 w-4" /> אישור המרצה הנבחר
          </button>
        </div>
      )}

      {responses.length === 0 && !assignedLecturer && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-border p-4 text-[14px] text-muted-foreground">
          <AlertCircle className="h-4 w-4" />
          עדיין לא נשלחו זימונים — בחר מרצים מהרשימה המומלצת או מהמאגר.
        </div>
      )}
    </section>
  );
}

const STATUS_CFG = {
  approved: { Icon: CheckCircle2, color: "text-green-600", label: "אישר זמינות", cls: "border-green-300 bg-green-50/50", textColor: "text-green-700" },
  declined: { Icon: X, color: "text-red-500", label: "לא זמין", cls: "border-red-200 bg-red-50/40", textColor: "text-red-600" },
  pending: { Icon: Clock, color: "text-muted-foreground", label: "ממתין לתשובה", cls: "border-border", textColor: "text-muted-foreground" },
};

function buildResponses(o) {
  if (o.invited?.length > 0) return o.invited;
  const preferred = o.preferred || [];
  const approvedCount = o.answers?.approved || 0;
  const declinedCount = o.answers?.declined || 0;
  return preferred.map((id, i) => ({
    lecturerId: id,
    status: i < approvedCount ? "approved" : i < approvedCount + declinedCount ? "declined" : "pending",
  }));
}

export default ProfileLecturers;