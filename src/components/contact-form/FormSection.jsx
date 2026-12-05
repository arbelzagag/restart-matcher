import { motion } from "framer-motion";

// אזור ממוספר בטופס הציבורי — מספר, כותרת, הסבר קצר והשדות.
export default function FormSection({ index, title, subtitle, done, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 * index, ease: [0.2, 0.8, 0.2, 1] }}
      className="border-t border-border pt-8 first:border-t-0 first:pt-0"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold tabular-nums transition-colors duration-300 ${
            done ? "bg-primary text-primary-foreground" : "bg-accent text-primary"
          }`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold leading-tight text-foreground sm:text-[20px]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[14px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="mt-6 grid gap-5">{children}</div>
    </motion.section>
  );
}