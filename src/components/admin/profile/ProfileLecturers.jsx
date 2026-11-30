import { useState, useMemo, useEffect, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import {
  Send, Users, CheckCircle2, Clock, X, UserCheck, ChevronDown, ChevronUp, Mail, MessageCircle, AlertCircle, Check, Eye, Trash2, RefreshCw, XCircle, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { lecturers, lecturerById, recommendLecturers } from "@/lib/sample-data";
import { CHANNEL_LABELS, SEND_STATUS_LABELS } from "@/lib/summons";
import {
  loadOpportunityInvitations,
  upsertInvitation,
  updateInvitationStatus,
  subscribeOpportunityInvitations,
  dbToResponse,
} from "@/lib/invitationService";
import { syncAnswers } from "@/lib/flow";
import { errorText } from "@/lib/schema/client";
import { InvitationMessageDialog } from "./InvitationMessageDialog";
import { ConfirmationSendDialog } from "./ConfirmationSendDialog";

// ניהול מרצים מלא: המלצות, בחירה ידנית, תצוגה מהירה של נבחרים, עריכת הודעת זימון, מעקב תשובות, בחירת מרצה.
// מקור האמת לזימונים: מסד הנתונים (LecturerInvitation). נתוני הדגמה משמשים כשאין רשומות.
export function ProfileLecturers({ opportunity, onUpdate }) {
  const [dbInvitations, setDbInvitations] = useState([]);
  const [dbLoaded, setDbLoaded] = useState(false);

  const reloadInvitations = useCallback(async () => {
    const rows = await loadOpportunityInvitations(opportunity.id);
    setDbInvitations(rows);
    setDbLoaded(true);
  }, [opportunity.id]);

  useEffect(() => {
    reloadInvitations();
    const unsubscribe = subscribeOpportunityInvitations(opportunity.id, () => {
      reloadInvitations();
    });
    return unsubscribe;
  }, [reloadInvitations, opportunity.id]);

  // תגובות: ממסד הנתונים (אם יש רשומות), אחרת נפילה לנתוני הדגמה.
  const responses = useMemo(() => {
    if (dbLoaded && dbInvitations.length > 0) {
      return dbInvitations.map(dbToResponse);
    }
    return buildResponses(opportunity);
  }, [dbInvitations, dbLoaded, opportunity]);

  // סנכרון תשובות מהמסד להזדמנות — כשמרצה מאשר (ידנית או מעצמו),
  // עדכון invited/answers גורם ללוח להציג "בחירת מרצה" כשלב הבא.
  useEffect(() => {
    if (!dbLoaded || dbInvitations.length === 0) return;
    const invited = dbInvitations.map((inv) => ({ lecturerId: inv.lecturer_id, status: inv.status || "pending" }));
    const answers = syncAnswers(invited);
    const cur = opportunity.invited || [];
    const sameInvited =
      invited.length === cur.length &&
      invited.every((r, i) => r.lecturerId === cur[i]?.lecturerId && r.status === cur[i]?.status);
    const curAns = opportunity.answers || {};
    const sameAnswers =
      answers.approved === (curAns.approved || 0) &&
      answers.declined === (curAns.declined || 0) &&
      answers.pending === (curAns.pending || 0);
    if (!sameInvited || !sameAnswers) {
      onUpdate({ invited, answers });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbLoaded, dbInvitations]);

  const approved = responses.filter((r) => r.status === "approved");
  const pending = responses.filter((r) => r.status === "pending");
  const declined = responses.filter((r) => r.status === "declined");
  const [showPool, setShowPool] = useState(false);
  const [showSelected, setShowSelected] = useState(true);
  const [poolSelection, setPoolSelection] = useState([]);
  const [selectedLecturer, setSelectedLecturer] = useState(opportunity.lecturer || "");
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const recommended = recommendLecturers(opportunity);
  const invitedIds = new Set(responses.map((r) => r.lecturerId));

  const addToPool = (id) => {
    if (!poolSelection.includes(id)) {
      setPoolSelection((p) => [...p, id]);
      setShowSelected(true);
    }
  };

  const removeFromPool = (id) => {
    setPoolSelection((p) => p.filter((x) => x !== id));
  };

  // נקרא לאחר שליחה — tracking הוא מפת { [lecturerId]: { channel, sendStatus, sentAt } }.
  // יוצר/מעדכן רשומות LecturerInvitation במסד הנתונים, ואז מעדכן את סטטוס ההזדמנות.
  const handleSent = async (tracking = {}) => {
    setSaving(true);
    const errors = [];
    for (const id of poolSelection) {
      const t = tracking[id] || {};
      try {
        await upsertInvitation(opportunity, id, t.channel || "email", t.sendStatus || "sent");
      } catch (err) {
        errors.push(errorText(err) || id);
      }
    }
    setSaving(false);

    if (errors.length > 0 && errors.length === poolSelection.length) {
      toast.error("השמירה במסד הנתונים נכשלה — הזימון לא נרשם");
      return;
    }
    if (errors.length > 0) {
      toast.error(`${errors.length} מתוך ${poolSelection.length} זימונים לא נשמרו`, { description: errors[0] });
    }

    // עדכון סטטוס ההזדמנות בלבד — פרטי הזימון נשמרים במסד.
    onUpdate({
      status: opportunity.status === "פרטים אושרו" ? "ממתין לתשובות" : opportunity.status,
    });
    setPoolSelection([]);
    setMessageDialogOpen(false);
    reloadInvitations();
  };

  // עדכון סטטוס תגובה ידני — מעדכן את רשומת ה-DB.
  const setResponse = async (lecturerId, status) => {
    const dbInv = dbInvitations.find((i) => i.lecturer_id === lecturerId);
    if (dbInv) {
      try {
        await updateInvitationStatus(dbInv.id, status);
        reloadInvitations();
      } catch (err) {
        toast.error(errorText(err) || "עדכון הסטטוס נכשל");
      }
    }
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
    setConfirmDialogOpen(true);
  };

  // נקרא רק לאחר שליחה מוצלחת מהדיאלוג — מעדכן מרצה ומעביר למתוכננת.
  const handleConfirmSent = () => {
    onUpdate({ lecturer: selectedLecturer, status: "אושרה" });
    setConfirmDialogOpen(false);
    toast.success("האישור נשלח — התיק עבר לשלב מתוכננת");
  };

  // החלפת מרצה — מאפס את הבחירה וחוזר להמתנה לתשובות.
  const handleChangeLecturer = () => {
    onUpdate({ lecturer: "", status: "ממתין לתשובות" });
    setSelectedLecturer("");
    toast.info("ניתן לבחור מרצה אחר מתוך המאשרים");
  };

  // סימון מרצה מאשר כלא זמין — מסיר מרשימת המאשרים ומאפס בחירה אם נבחר.
  const handleMarkUnavailable = async (lecturerId) => {
    await setResponse(lecturerId, "declined");
    if (opportunity.lecturer === lecturerId) {
      onUpdate({ lecturer: "", status: "ממתין לתשובות" });
      setSelectedLecturer("");
      toast.info("המרצה סומן כלא זמין — ניתן לבחור מרצה אחר");
    } else {
      toast.info("המרצה סומן כלא זמין");
    }
  };

  const assignedLecturer = opportunity.lecturer ? lecturerById(opportunity.lecturer) : null;

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-primary" />
        <h2 className="text-[20px] font-bold text-foreground">ניהול מרצים</h2>
      </div>

      {/* המרצה שנבחר — עם אפשרות החלפה */}
      {assignedLecturer && (
        <div className="mt-4 rounded-xl border border-green-200 bg-green-50/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-[16px] font-bold text-green-700">
              {assignedLecturer.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="text-[16px] font-bold text-foreground">
                <Link to="/lecturers/$lecturerId" params={{ lecturerId: assignedLecturer.id }} className="transition-colors hover:text-primary hover:underline">
                  {assignedLecturer.name}
                </Link>
              </div>
              <div className="text-[14px] text-muted-foreground">{assignedLecturer.topics.join(" · ")}</div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3 py-1 text-[13px] font-semibold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> נבחר
            </span>
          </div>
          {opportunity.status !== "בוצעה" && (
            <button
              onClick={handleChangeLecturer}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" /> החלף מרצה
            </button>
          )}
        </div>
      )}

      {/* מרצים נבחרו לזימון — תצוגה מהירה */}
      {poolSelection.length > 0 && (
        <div className="mt-4">
          <button
            onClick={() => setShowSelected((s) => !s)}
            className="flex w-full items-center justify-between rounded-xl border border-primary/30 bg-accent/40 px-4 py-3 text-right transition-colors hover:bg-accent/60"
          >
            <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
              <Check className="h-4 w-4 text-primary" />
              מרצים נבחרו לזימון ({poolSelection.length})
            </span>
            {showSelected ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showSelected && (
            <div className="mt-2 space-y-1.5">
              {poolSelection.map((id) => {
                const l = lecturerById(id);
                if (!l) return null;
                return (
                  <div key={id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="text-[14px] font-semibold text-foreground">{l.name}</div>
                        <div className="text-[12px] text-muted-foreground">{l.email}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromPool(id)}
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600"
                      title="הסר מהרשימה"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              <button
                onClick={() => setMessageDialogOpen(true)}
                className="btn-primary mt-2 w-full"
              >
                <Send className="h-4 w-4" /> עריכת הודעה ושליחת זימונים
              </button>
            </div>
          )}
        </div>
      )}

      {/* מרצים מומלצים */}
      <div className="mt-5">
        <h3 className="text-[15px] font-bold text-foreground">מרצים מומלצים</h3>
        <p className="text-[13px] text-muted-foreground">מדורגים לפי התאמת נושאים וכמות הרצאות</p>
        <div className="mt-3 space-y-2">
          {recommended.map((lec, i) => {
            const isInvited = invitedIds.has(lec.id);
            const isInPool = poolSelection.includes(lec.id);
            return (
              <div
                key={lec.id}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${
                  isInPool
                    ? "border-primary/40 bg-accent/30"
                    : "border-border bg-muted/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-accent-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-semibold text-foreground">
                      <Link to="/lecturers/$lecturerId" params={{ lecturerId: lec.id }} className="transition-colors hover:text-primary hover:underline">
                        {lec.name}
                      </Link>
                    </div>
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
                  ) : isInPool ? (
                    <button
                      onClick={() => removeFromPool(lec.id)}
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                    >
                      <Check className="h-3.5 w-3.5" /> נבחר
                    </button>
                  ) : (
                    <button
                      onClick={() => addToPool(lec.id)}
                      className="btn-ghost"
                      style={{ height: 32, fontSize: 13, padding: "0 0.75rem" }}
                    >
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
                  <SendMeta r={r} />
                  <div className="mt-2 flex flex-wrap gap-2 pr-8">
                    <button
                      onClick={() => setResponse(r.lecturerId, "approved")}
                      className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        r.status === "approved" ? "bg-green-600 text-white" : "bg-green-100 text-green-700 hover:bg-green-200"
                      }`}
                    >
                      סמן כאישר
                    </button>
                    {r.status === "approved" && (
                      <button
                        onClick={() => handleMarkUnavailable(r.lecturerId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[12px] font-semibold text-red-600 transition-colors hover:bg-red-100"
                      >
                        <XCircle className="h-3 w-3" /> סמן כלא זמין
                      </button>
                    )}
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
            <UserCheck className="h-4 w-4" /> אישור ושליחה
          </button>
        </div>
      )}

      {responses.length === 0 && !assignedLecturer && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-border p-4 text-[14px] text-muted-foreground">
          <AlertCircle className="h-4 w-4" />
          עדיין לא נשלחו זימונים — בחר מרצים מהרשימה המומלצת או מהמאגר.
        </div>
      )}

      <InvitationMessageDialog
        opportunity={opportunity}
        lecturerIds={poolSelection}
        open={messageDialogOpen}
        onClose={() => setMessageDialogOpen(false)}
        onSent={handleSent}
      />

      <ConfirmationSendDialog
        opportunity={opportunity}
        lecturerId={selectedLecturer}
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        onConfirm={handleConfirmSent}
      />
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

// תצוגת ערוץ/סטטוס/תאריך של השליחה האחרונה בכרטיס המרצה.
function SendMeta({ r }) {
  if (!r.channel && !r.sentAt) return null;
  const channelLabel = CHANNEL_LABELS[r.channel] || r.channel || "";
  const statusLabel = SEND_STATUS_LABELS[r.sendStatus] || "";
  const dateLabel = formatSentDate(r.sentAt);
  const Icon = r.channel === "whatsapp" ? MessageCircle : Mail;
  const statusColor =
    r.sendStatus === "sent" ? "text-green-700"
    : r.sendStatus === "opened" ? "text-amber-700"
    : r.sendStatus === "failed" ? "text-red-600"
    : "text-muted-foreground";
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pr-8 text-[12px] text-muted-foreground">
      {channelLabel && (
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <Icon className="h-3.5 w-3.5" /> {channelLabel}
        </span>
      )}
      {statusLabel && <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>}
      {dateLabel && <span>· {dateLabel}</span>}
    </div>
  );
}

function formatSentDate(d) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleString("he-IL", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem",
    });
  } catch {
    return String(d);
  }
}

export default ProfileLecturers;