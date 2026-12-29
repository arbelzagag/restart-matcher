import PageTabs from "@/components/PageTabs";
import { LECTURER_STAGES } from "@/lib/lecturer-enums";

// לשוניות סטטוס של מאגר המרצים. ערך ריק — כל המרצים.
export default function PoolStatusTabs({ value, onChange, counts, className }) {
  const tabs = [{ value: "", label: "הכול" }, ...LECTURER_STAGES].map((t) => ({ key: t.value, label: t.label, count: counts ? counts[t.value || "all"] || 0 : null }));
  return <PageTabs tabs={tabs} value={value} onChange={onChange} label="סטטוס מרצה" className={className} />;
}
