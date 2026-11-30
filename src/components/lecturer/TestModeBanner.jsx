import { FlaskConical } from "lucide-react";

export default function TestModeBanner({ name }) {
  return (
    <div className="mb-4 flex items-center gap-2 rounded-lg border border-chart-4/30 bg-chart-4/10 px-4 py-2 text-sm font-semibold text-chart-4">
      <FlaskConical className="h-4 w-4 shrink-0" />
      <span>מצב בדיקה — מוצג כמרצה: {name}</span>
    </div>
  );
}