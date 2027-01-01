// דיאלוג יצירת לקוח חדש — שדה יחיד (שם ארגון, חובה). לאחר היצירה מנווט לתיק הלקוח.
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { adminSaveRecord } from "@/lib/data-fns";
import { toast } from "sonner";
import { actionErrorText } from "@/lib/action-error";

export function NewAccountDialog({ open, onClose }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const res = await adminSaveRecord({
        data: { entity: "Account", data: { account_name: trimmed } },
      });
      if (!res.ok) {
        toast.error("שגיאה ביצירת לקוח", { description: Object.values(res.errors || {})[0] });
        setSaving(false);
        return;
      }
      toast.success("הלקוח נוצר");
      onClose();
      setName("");
      navigate({ to: "/accounts/$accountId", params: { accountId: res.record.id } });
    } catch (e) {
      toast.error("שגיאה ביצירת לקוח", { description: actionErrorText(e) });
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[420px]" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right">לקוח חדש</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] text-muted-foreground">
              שם הארגון / הלקוח <span className="text-destructive">*</span>
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !saving && name.trim() && handleSave()}
              placeholder="שם הלקוח"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className="btn-primary flex-1"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "צור לקוח"}
            </button>
            <button onClick={onClose} className="btn-ghost flex-1">
              ביטול
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default NewAccountDialog;