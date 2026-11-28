import { motion } from "framer-motion";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";

// כותרת מסך "פניות אליי": ברכה, מונה פניות ממתינות ופס התקדמות מפולח.
export function RequestsHeader({ name, photoUrl, total, answeredCount }) {
  const pending = total - answeredCount;
  const firstName = name.replace("ד״ר ", "").split(" ")[0];
  const subtitle = total === 0 ? null : pending > 0 ? "היי, יש הרצאה שיכולה להתאים לך!" : "כל הפניות נענו, תודה!";

  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="mb-10 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between"
    >
      <div className="flex items-center gap-4">
        <LecturerAvatar name={name} photoUrl={photoUrl} size="header" />
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-foreground md:text-[40px]">היי, {firstName}!</h1>
          {subtitle && <p className="mt-1 text-[15px] text-muted-foreground md:text-lg">{subtitle}</p>}
        </div>
      </div>

      {total > 0 && (
        <div className="w-full md:w-64">
          <div className="hidden items-baseline gap-2 md:flex">
            <motion.span key={pending} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[56px] font-semibold leading-none text-accent-foreground">
              {pending}
            </motion.span>
            <span className="text-[15px] text-muted-foreground">פניות מחכות לתשובה</span>
          </div>
          <div className="mt-0 flex gap-1 md:mt-4">
            {Array.from({ length: total }).map((_, i) => (
              <div key={i} className="h-2 flex-1 overflow-hidden rounded bg-border/60">
                <motion.div
                  className="h-full bg-primary"
                  initial={false}
                  animate={{ width: i < answeredCount ? "100%" : "0%" }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {answeredCount} מתוך {total} נענו
            <span className="md:hidden">{pending > 0 ? ` · ${pending} מחכות לתשובה` : ""}</span>
          </p>
        </div>
      )}
    </motion.header>
  );
}

export default RequestsHeader;