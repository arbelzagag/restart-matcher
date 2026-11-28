// שורת פרט בהרצאה — אותה הצגה בכל כרטיסי ההרצאות באזור המרצה.
export function LectureDetail({ icon: Icon, label, value, strong }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className={strong ? "text-sm font-semibold text-primary" : "text-sm text-foreground"}>{value}</div>
      </div>
    </div>
  );
}

export default LectureDetail;