import { Mail, MessageCircle, Phone, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = [
  { key: "phone", label: "שיחת טלפון", Icon: Phone },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { key: "email", label: "אימייל", Icon: Mail },
  { key: "internal_note", label: "הערה פנימית", Icon: StickyNote },
];

// סוג הפעילות — ארבעה אייקונים קטנים, אחד מסומן.
export default function ActivityTypeIcons({ value, onChange }) {
  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label="סוג הפעילות">
      {ICONS.map(({ key, label, Icon }) => {
        const on = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={label}
            title={label}
            onClick={() => onChange(key)}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
              on ? "bg-accent text-primary" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
