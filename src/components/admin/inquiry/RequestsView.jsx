import { responseGroupOf } from "@/lib/response-groups";
import { approvalValid } from "@/lib/approval-validity";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { BLOCK_ORDER } from "./lecturer-blocks";
import LecturerResponses from "./LecturerResponses";

const TH = "text-[12px] font-semibold text-muted-foreground";

// משפט אחד שמסכם איפה הדברים עומדים — קודם מה שאפשר לעשות עכשיו, ואחריו השאר.
export function summaryOf(rows, canAssign) {
  const n = (f) => rows.filter(f).length;
  const ok = n((r) => r.group === "approved" && r.valid);
  const old = n((r) => r.group === "approved" && !r.valid);
  const alt = n((r) => r.group === "alt");
  const int = n((r) => r.group === "interested");
  const wait = n((r) => r.group === "pending");
  const no = n((r) => r.group === "declined");
  return [
    ok && { text: `${ok === 1 ? "התקבל אישור אחד" : `${ok} אישרו`}${canAssign ? " — אפשר לשבץ" : ""}`, color: "#15803d" },
    alt && { text: alt === 1 ? "יש הצעה למועד אחר" : `${alt} הציעו מועד אחר`, color: "#1d4ed8" },
    old && { text: old === 1 ? "אישור אחד הוא למועד אחר" : `${old} אישרו למועד אחר` },
    int && { text: int === 1 ? "יש התעניינות אחת" : `${int} מעוניינים` },
    wait && { text: wait === 1 ? "תשובה אחת עוד לא הגיעה" : `${wait} עוד לא ענו` },
    no && { text: no === 1 ? "אחד לא זמין" : `${no} לא זמינים` },
  ].filter(Boolean);
}

// בקשות הזמינות: משפט מצב, שורת כותרות אחת, ובלוק פתוח לכל מצב תשובה.
// בכל בלוק המרצה שהלקוח ביקש ראשון, ואחריו מי שהאישור שלו תקף. השיבוץ — מהשורה של מי שאישר (onAssign).
export default function RequestsView({ live, byId, preferred, opportunity, onAssign, ranks, ...rowProps }) {
  const rows = live
    .filter((r) => byId.get(r.lecturerId))
    .map((r) => {
      const group = responseGroupOf(r);
      return { invite: r, lecturer: byId.get(r.lecturerId), group, valid: group === "approved" && approvalValid(r, opportunity), rank: ranks?.get(r.lecturerId) };
    })
    .sort((a, b) => BLOCK_ORDER.indexOf(a.group) - BLOCK_ORDER.indexOf(b.group) ||
      Number(preferred.has(b.invite.lecturerId)) - Number(preferred.has(a.invite.lecturerId)) || Number(b.valid) - Number(a.valid));

  if (!rows.length) return <p className="py-1 text-[13px] text-muted-foreground">עוד לא נשלחו בקשות זמינות</p>;

  return (
    <>
      <p className="text-[15.5px] leading-normal text-foreground">
        {summaryOf(rows, !!onAssign).map((p, i) => (
          <span key={p.text}>
            {i > 0 && " · "}
            <span className={p.color ? "font-bold" : undefined} style={p.color ? { color: p.color } : undefined}>{p.text}</span>
          </span>
        ))}
      </p>
      <div className="lec-row lec-req !py-0" aria-hidden="true">
        <span className={TH}>מרצה</span>
        <span className={`${TH} text-center`}>ערכים</span>
        <span className={`${TH} text-center`} title={`הרצאות שהתקיימו ב־${MEASUREMENT_MONTHS} החודשים האחרונים`}>הרצאות</span>
        <span className={`${TH} ps-1.5`}>קשר</span>
      </div>
      <LecturerResponses rows={rows} preferred={preferred} onAssign={onAssign} opportunityId={opportunity?.id} {...rowProps} />
    </>
  );
}
