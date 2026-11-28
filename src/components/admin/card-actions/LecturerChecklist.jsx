import { Checkbox } from "@/components/ui/checkbox";
import { lecturerById } from "@/lib/sample-data";

export function LecturerChecklist({ lecturerIds, selectedIds, onChange }) {
  return (
    <div className="space-y-2">
      {lecturerIds.map((id) => {
        const l = lecturerById(id);
        if (!l) return null;
        const checked = selectedIds.includes(id);
        return (
          <label key={id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/50">
            <Checkbox
              checked={checked}
              onCheckedChange={(c) => {
                if (c) onChange([...selectedIds, id]);
                else onChange(selectedIds.filter((x) => x !== id));
              }}
            />
            <div className="flex-1">
              <div className="text-[15px] font-semibold text-foreground">{l.name}</div>
              <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
            </div>
            <div className="text-[13px] text-muted-foreground">{l.lecturesDone} הרצאות</div>
          </label>
        );
      })}
    </div>
  );
}

export default LecturerChecklist;