// טבלת היסטוריית הזדמנויות — מסנני סטטוס ושורות צפופות.
import { topicLine } from "@/lib/topic-label";
import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Phone, ChevronLeft } from "lucide-react";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { stageOf, boardOf } from "@/lib/board";

const TABS = [
  { key: "all", label: "כל ההזדמנויות" },
  { key: "open", label: "בטיפול" },
  { key: "done", label: "התקיימה / הושלמה" },
  { key: "closed", label: "בוטלה" },
];

// סטטוס → סוג pill (צבע)
function pillClass(stage) {
  if (stage === "בוצעה") return "bg-[#dff4ea] text-[#14633f]";
  if (stage === "בוטלה") return "bg-[#e8edee] text-[#4d646b]";
  if (stage === "אושרה" || stage === "חדשה" || stage === "פרטים אושרו") return "bg-[#e6effb] text-[#1e3f7a]";
  // ממתין לתשובות, מרצה נבחר
  return "bg-[#fdf1d6] text-[#7a5200]";
}

export function OpportunitiesLedger({ opportunities, contacts, lecturers, accountName }) {
  const [tab, setTab] = useState("all");

  const contactMap = useMemo(() => new Map(contacts.map((c) => [c.id, c])), [contacts]);
  const lecturerMap = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);

  const rows = useMemo(() => opportunities.map((o) => {
    const board = boardOf(o);
    const stage = stageOf(o);
    const contact = contactMap.get(o.requester_contact_id);
    const lecturer = lecturerMap.get(o.assigned_lecturer_id);
    const date = o.confirmed_datetime ? String(o.confirmed_datetime).slice(0, 10) : o.requested_date || "";
    return {
      id: o.id,
      // הכותרת הראשית — תמיד שם הארגון; הנושא מוצג מתחתיו כדי להבדיל בין הפניות של אותו לקוח.
      title: accountName || o.opportunity_title,
      number: o.inquiry_number || null,
      topic: o.requested_topic || "",
      location: o.confirmed_location || o.requested_location || "",
      contactName: contact?.full_name || o.requester_name || "",
      contactPhone: contact?.phone || o.requester_phone || "",
      contactReview: o.contact_review_needed === true,
      date,
      stage,
      boardState: board.boardState,
      lecturerName: lecturer?.full_name || "",
      lecturerId: o.assigned_lecturer_id || null,
    };
  }), [opportunities, contactMap, lecturerMap, accountName]);

  const counts = useMemo(() => ({
    all: rows.length,
    open: rows.filter((r) => r.boardState === "open").length,
    done: rows.filter((r) => r.boardState === "done").length,
    closed: rows.filter((r) => r.boardState === "closed").length,
  }), [rows]);

  const filtered = tab === "all" ? rows : rows.filter((r) => r.boardState === tab);

  return (
    <section className="rise-anim rounded-3xl border border-[#d6e0e2] bg-white p-6 shadow-[0_10px_32px_rgba(28,44,49,0.06)] md:p-10">
      <h3 className="mb-6 text-3xl font-extrabold text-[#1c2c31] md:text-4xl">היסטוריית פניות ({rows.length})</h3>

      {/* מסננים */}
      <div className="mb-7 flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`h-12 rounded-xl border px-6 text-base font-semibold transition-all focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#00707a] ${
              tab === t.key
                ? "border-[#1c2c31] bg-[#1c2c31] text-white"
                : "border-[#d6e0e2] bg-white text-[#4d646b] hover:bg-[#f3f6f6] active:bg-[#e3f1f2]"
            }`}
          >
            {t.label} <span className="opacity-70">({counts[t.key]})</span>
          </button>
        ))}
      </div>

      {/* טבלה */}
      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#d6e0e2] py-8 text-center text-sm text-[#8a9ca1]">אין פניות בקטגוריה זו</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#d6e0e2]">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="bg-[#1c2c31] text-right text-sm font-semibold text-white">
                <th className="px-7 py-5">הזדמנות</th>
                <th className="px-7 py-5">איש קשר</th>
                <th className="px-7 py-5">תאריך</th>
                <th className="px-7 py-5">סטטוס</th>
                <th className="px-7 py-5">מרצה</th>
                <th className="px-7 py-5"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr
                  key={r.id}
                  className={`border-t border-[#d6e0e2] transition-colors hover:bg-[#e3f1f2] ${
                    i % 2 === 1 ? "bg-[#f3f6f6]" : "bg-white"
                  }`}
                >
                  <td className="px-7 py-5">
                    <Link to="/opportunities/$id" params={{ id: r.id }} className="block">
                      <b className="block text-lg font-bold text-[#1c2c31] hover:underline">{r.title}</b>
                      <small className="block text-sm text-[#4d646b]">{[r.number && `פנייה ${r.number}`, topicLine(r.topic)].filter(Boolean).join(" · ")}</small>
                      {r.location && <small className="block text-sm font-light text-[#4d646b]">{r.location}</small>}
                    </Link>
                  </td>
                  <td className="px-7 py-5">
                    {r.contactName ? (
                      <div className="flex items-center gap-3">
                        {r.contactPhone && (
                          <a
                            href={`tel:${r.contactPhone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#9fd3d8] bg-[#e3f1f2] transition-colors hover:bg-[#c9e6e9] focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#00707a]"
                          >
                            <Phone className="h-5 w-5 text-[#00707a]" strokeWidth={2} />
                          </a>
                        )}
                        <span className="text-base font-semibold text-[#2d4249]">{r.contactName}</span>
                        {r.contactReview && (
                          <span className="whitespace-nowrap rounded-full bg-[#fdf1d6] px-2.5 py-0.5 text-xs font-bold text-[#7a5200]">לבדוק איש קשר</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-base text-[#8a9ca1]">—</span>
                    )}
                  </td>
                  <td className="px-7 py-5 text-base font-light text-[#2d4249]">{r.date ? formatDate(r.date) : "טרם נקבע"}</td>
                  <td className="px-7 py-5">
                    <span className={`inline-block rounded-full px-5 py-1.5 text-sm font-bold ${pillClass(r.stage)}`}>
                      {r.stage}
                    </span>
                  </td>
                  <td className="px-7 py-5">
                    {r.lecturerName ? (
                      <LecturerLink lecturerId={r.lecturerId} title={`לכרטיס של ${r.lecturerName}`} className="hover:no-underline">
                        <LecturerPill name={r.lecturerName} confirmed={r.stage === "אושרה" || r.stage === "בוצעה"} />
                      </LecturerLink>
                    ) : (
                      <span className="text-base text-[#8a9ca1]">טרם נבחר</span>
                    )}
                  </td>
                  <td className="px-7 py-5">
                    <Link to="/opportunities/$id" params={{ id: r.id }}>
                      <ChevronLeft className="h-5 w-5 text-[#8a9ca1] transition-colors hover:text-[#1c2c31]" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LecturerPill({ name, confirmed }) {
  const initials = name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return (
    <span className="inline-flex items-center gap-3 rounded-full border border-[#d6e0e2] bg-white py-1.5 pl-4 pr-1.5 text-base font-semibold text-[#2d4249]">
      <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white ${confirmed ? "bg-[#00707a]" : "bg-[#8a9ca1]"}`}>
        {initials}
      </span>
      {name}
      <span className={`h-3 w-3 rounded-full ${confirmed ? "bg-[#10a56a] shadow-[0_0_0_3px_#d1f3e3]" : "bg-[#e0a020] shadow-[0_0_0_3px_#fdf1d6]"}`} />
    </span>
  );
}

function formatDate(d) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunitiesLedger;