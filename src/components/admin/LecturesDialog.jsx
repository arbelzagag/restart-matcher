// חלונית הצגת ההרצאות שהמרצה העביר — כותרות ההזדמנויות שהושלמו.
import { topicLine } from "@/lib/topic-label";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useServerFn } from "@tanstack/react-start";
import { adminLoadLecturerPerformed } from "@/lib/view-fns";

export function LecturesDialog({ lecturerId, lecturerName, open, onOpenChange }) {
  const loadHistory = useServerFn(adminLoadLecturerPerformed);
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !lecturerId) return;
    let active = true;
    setLoading(true);
    loadHistory({ data: { lecturerId } })
      .then((rows) => {
        if (!active) return;
        setItems(rows || []);
      })
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [open, lecturerId]); // eslint-disable-line react-hooks/exhaustive-deps

  // פותח את ההזדמנות המשויכת להרצאה וסוגר את החלונית.
  const openOpportunity = (id) => {
    onOpenChange(false);
    navigate({ to: `/opportunities/${id}` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle style={{ color: "#00707A" }}>
            ההרצאות שהעביר{lecturerName ? ` — ${lecturerName}` : ""}
          </DialogTitle>
          <DialogDescription>
            {loading ? "טוען…" : `${items.length} הרצאות שהתקיימו`}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10" style={{ color: "#4b6468" }}>
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-[15px]" style={{ color: "#4b6468" }}>
            עדיין אין הרצאות שהתקיימו
          </div>
        ) : (
          <ul className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {items.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => openOpportunity(r.id)}
                  className="group w-full rounded-xl p-3 text-right transition-colors"
                  style={{ background: "#F3F6F6", border: "1px solid #e3ebed" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold leading-snug" style={{ color: "#12363b" }}>
                      {r.org || "ללא שם ארגון"}
                    </p>
                    <ExternalLink
                      className="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                      style={{ color: "#00707A" }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-[13px]" style={{ color: "#4b6468" }}>
                    {[topicLine(r.topic), r.date].filter(Boolean).join(" · ")}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default LecturesDialog;