// טבלת היסטוריית הזדמנויות עם מסנני סטטוס ושורות מפוספסות.
import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Inbox, Phone, ChevronLeft } from "lucide-react";
import { stageOf, boardOf } from "@/lib/board";

const TABS = [
  { key: "all", label: "כל ההזדמנויות" },
  { key: "open", label: "בטיפול" },
  { key: "done", label: "התקיימה / הושלמה" },
  { key: "closed", label: "בוטלה" },
];

const PILL = {
  "חדשה": "bg-blue-50 text-blue-800",
  "פרטים אושרו": "bg-blue-50 text-blue-800",
  "ממתין לתשובות": "bg-amber-50 text-amber-800",
  "מרצה נבחר": "bg-amber-50 text-amber-800",
  "אושרה": "bg-blue-50 text-blue-800",
  "בוצעה": "bg-emerald-50 text-emerald-800",
  "בוטלה": "bg-slate-100 text-slate-600",
};

export function OpportunitiesLedger({ opportunities, contacts, lecturers }) {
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
      title: o.opportunity_title,
      location: o.confirmed_location || o.requested_location || "",
      contactName: contact?.full_name || "",
      contactPhone: contact?.phone || "",
      date,
      stage,
      boardState: board.boardState,
      lecturerName: lecturer?.full_name || "",
    };
  }), [opportunities, contactMap, lecturerMap]);

  const counts = useMemo(() => ({
    all: rows.length,
    open: rows.filter((r) => r.boardState === "open").length,
    done: rows.filter((r) => r.boardState === "done").length,
    closed: rows.filter((r) => r.boardState === "closed").length,
  }), [rows]);

  const filtered = tab === "all" ? rows : rows.filter((r) => r.boardState === tab);

  return (
    <section className="rise-anim rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_16px_44px_rgba(15,23,42,0.06)] md:p-10">
      <div className="mb-7 flex items-center gap-3">
        <Inbox className="h-8 w-8 text-emerald-600" strokeWidth={2} />
        <h3 className="text-2xl font-bold text-slate-900 md:text-[30px]">היסטוריית פניות ({rows.length})</h3>
      </div>

      {/* מסננים */}
      <div className="mb-7 flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`h-12 rounded-xl border px-6 text-base font-semibold transition-all ${
              tab === t.key
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            {t.label} <span className="opacity-70">({counts[t.key]})</span>
          </button>
        ))}
      </div>

      {/* טבלה */}
      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">אין פניות בקטגוריה זו</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="bg-slate-900 text-right text-sm font-semibold text-white">
                <th className="px-6 py-4">הזדמנות</th>
                <th className="px-6 py-4">איש קשר</th>
                <th className="px-6 py-4">תאריך</th>
                <th className="px-6 py-4">סטטוס</th>
                <th className="px-6 py-4">מרצה</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr
                  key={r.id}
                  className={`border-t border-slate-200 transition-colors hover:bg-emerald-50 ${
                    i % 2 === 1 ? "bg-slate-50" : "bg-white"
                  }`}
                >
                  <td className="px-6 py-5">
                    <Link to="/opportunities/$id" params={{ id: r.id }} className="block">
                      <b className="block text-base font-bold text-slate-900 hover:underline">{r.title}</b>
                      {r.location && <small className="text-sm font-light text-slate-500">{r.location}</small>}
                    </Link>
                  </td>
                  <td className="px-6 py-5">
                    {r.contactName ? (
                      <div className="flex items-center gap-3">
                        {r.contactPhone && (
                          <a
                            href={`tel:${r.contactPhone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 transition-colors hover:bg-emerald-100"
                          >
                            <Phone className="h-4 w-4 text-emerald-600" strokeWidth={2} />
                          </a>
                        )}
                        <span className="text-sm font-semibold text-slate-700">{r.contactName}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-5 text-sm font-light text-slate-600">{r.date ? formatDate(r.date) : "טרם נקבע"}</td>
                  <td className="px-6 py-5">
                    <span className={`inline-block rounded-full px-5 py-1.5 text-sm font-bold ${PILL[r.stage] || "bg-slate-100 text-slate-600"}`}>
                      {r.stage}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    {r.lecturerName ? (
                      <LecturerPill name={r.lecturerName} confirmed={r.stage === "אושרה" || r.stage === "בוצעה"} />
                    ) : (
                      <span className="text-sm text-slate-400">טרם נבחר</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <Link to="/opportunities/$id" params={{ id: r.id }}>
                      <ChevronLeft className="h-5 w-5 text-slate-400 transition-colors hover:text-slate-600" />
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
    <span className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-1.5 text-sm font-semibold text-slate-700">
      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white ${confirmed ? "bg-emerald-600" : "bg-slate-400"}`}>
        {initials}
      </span>
      {name}
      <span className={`h-3 w-3 rounded-full ${confirmed ? "bg-emerald-500 shadow-[0_0_0_3px_#D1FAE5]" : "bg-amber-500 shadow-[0_0_0_3px_#FEF3C7]"}`} />
    </span>
  );
}

function formatDate(d) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunitiesLedger;