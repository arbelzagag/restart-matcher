import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// רשימה עם כותרת שאפשר לצמצם ולהרחיב.
export default function CollapsibleSection({ title, count, className, children }) {
  const [open, setOpen] = useState(true);
  return (
    <section className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mb-4 flex w-full items-center gap-3 text-right"
      >
        <h2 className="m-0 text-[20px] font-bold text-[#25383D]">{title}</h2>
        <span className="rounded-full bg-[#e0f4f7] px-2.5 py-0.5 text-[13px] font-semibold text-[#00808f]">{count}</span>
        <span className="mr-auto flex items-center gap-1 text-[13px] text-[#5d7378]">
          {open ? "הסתר" : "הצג"}
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}