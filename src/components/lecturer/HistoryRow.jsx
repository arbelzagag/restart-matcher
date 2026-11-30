const TONE = {
  "התקיימה": "bg-[#e3f3e6] text-[#2f6b3a]",
  "שובץ למרצה אחר": "bg-[#eef1f2] text-[#5d7378]",
  "עדכנת לא זמין": "bg-[#eef1f2] text-[#5d7378]",
};

const fmt = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("he-IL", { timeZone: "UTC" }) : "");

export default function HistoryRow({ request }) {
  const tone = TONE[request.outcome] || "bg-[#fbeae6] text-[#9a3b26]";
  return (
    <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-[#d5e2e4] bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-[15px] font-semibold text-[#25383D]">{request.topic || request.org}</p>
        <p className="text-[13px] text-[#5d7378]">{fmt(request.oppDate)}</p>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${tone}`}>{request.outcome}</span>
    </div>
  );
}