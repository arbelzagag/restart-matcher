import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export default function CopyLinkButton({ path, icon: Icon, label = "העתקת קישור" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("הקישור הועתק");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("ההעתקה נכשלה, נסו שוב");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={label}
      aria-label={label}
      className={`flex shrink-0 items-center justify-center rounded-[10px] text-primary transition-colors hover:bg-accent ${Icon ? "h-10 w-10" : "h-9 w-9"}`}
    >
      {copied ? <Check className="h-4 w-4" /> : Icon ? <Icon className="h-[18px] w-[18px]" /> : <Copy className="h-4 w-4 opacity-70" />}
    </button>
  );
}