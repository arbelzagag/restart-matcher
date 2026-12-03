import { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

// קוד ההטמעה לאתר העמותה + קישור ישיר לטופס.
export default function EmbedCodeCard() {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/form`;
  const code = `<iframe src="${url}" style="width:100%;min-height:1100px;border:0;" title="טופס פנייה RESTART"></iframe>`;
  const copy = async (text) => { await navigator.clipboard.writeText(text); toast.success("הועתק"); };

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-[17px] font-bold text-foreground">הטמעה באתר העמותה</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">מדביקים את הקוד בעמוד באתר. שינויים שנשמרים כאן מופיעים שם מיד.</p>
      <pre dir="ltr" className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-muted p-3 text-left text-[12px] text-foreground">{code}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => copy(code)} className="btn-secondary" style={{ height: 36 }}><Copy className="h-4 w-4" /> העתקת קוד</button>
        <button type="button" onClick={() => copy(url)} className="btn-ghost" style={{ height: 36 }}><Copy className="h-4 w-4" /> העתקת קישור</button>
        <a href={url} target="_blank" rel="noreferrer" className="btn-ghost" style={{ height: 36 }}><ExternalLink className="h-4 w-4" /> פתיחת הטופס</a>
      </div>
    </section>
  );
}