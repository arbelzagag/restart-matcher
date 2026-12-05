import { Link } from "@tanstack/react-router";
import { Users } from "lucide-react";

// כשאף מרצה לא אישר זמינות — אין שיבוץ אוטומטי; ניר בוחר מועמדים נוספים בתיק הפנייה.
export function MoreCandidates({ opportunityId }) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
      <div className="text-[15px] font-bold text-amber-800">אף מרצה לא אישר זמינות</div>
      <p className="mt-1 text-[13px] text-amber-800/90">
        התשובות נשמרות. אפשר לשלוח בקשות זמינות למועמדים נוספים מתוך תיק הפנייה.
      </p>
      <Link to="/opportunities/$id" params={{ id: String(opportunityId) }} className="btn-secondary mt-3 w-full">
        <Users className="h-4 w-4" /> בחירת מועמדים נוספים
      </Link>
    </div>
  );
}

export default MoreCandidates;