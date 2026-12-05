// מצב תשובות המרצים בנקודות קטנות: ירוק אישר, אדום לא זמין, חלול טרם השיב.
export default function AnswerDots({ answers }) {
  const a = answers || {};
  const dots = [
    ...Array(a.approved || 0).fill("bg-emerald-600"),
    ...Array(a.declined || 0).fill("bg-red-600"),
    ...Array(a.pending || 0).fill("border-2 border-slate-400 bg-white"),
  ];
  if (!dots.length) return null;
  const title = `${a.approved || 0} אישרו · ${a.declined || 0} לא זמינים · ${a.pending || 0} טרם השיבו`;
  return (
    <div className="flex items-center gap-1" title={title}>
      {dots.map((cls, i) => (
        <span key={i} className={`h-2.5 w-2.5 rounded-full ${cls}`} />
      ))}
    </div>
  );
}