import ResponseRow from "./ResponseRow";

// בקשות הזמינות ברשימה אחת, לפי סדר הטיפול שנקבע מעל: אישרו · הציעו מועד חלופי · ממתינים · לא זמינים.
// כל מרצה מופיע פעם אחת ומצבו בכרטיס; הצעת מועד חלופי אינה אישור למועד המקורי. השיבוץ עצמו — באזור השיבוץ.
export default function LecturerResponses({ rows, preferred, onCancelInvite, onAltDate, busy, waDetails }) {
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <ResponseRow
          key={r.invite.id}
          lecturer={r.lecturer}
          invite={r.invite}
          group={r.group}
          preferred={preferred.has(r.lecturer.id)}
          onCancelInvite={onCancelInvite}
          onAltDate={onAltDate}
          busy={busy}
          waDetails={waDetails}
        />
      ))}
    </div>
  );
}