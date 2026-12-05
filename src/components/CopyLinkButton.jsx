import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export default function CopyLinkButton({ path }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("הקישור הועתק", { description: url });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("ההעתקה נכשלה, נסו שוב");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title="העתקת קישור"
      aria-label="העתקת קישור"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
    >
      {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}