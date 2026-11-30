import { motion } from "framer-motion";

// כותרת מסך "פניות אליי": ברכה, תמונת מרצה וסיכום קצר של הפניות.
export function RequestsHeader({ name, photoUrl, pendingCount, awaitingCount }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="mb-9 flex flex-col gap-6 rounded-2xl border border-[#d5e2e4] bg-white px-7 py-7 shadow-[0_8px_28px_rgba(37,56,61,0.08)] md:flex-row md:items-center md:gap-7 md:px-8"
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={name}
          className="h-20 w-20 shrink-0 rounded-full border-[3px] border-[#00ACC1] object-cover md:h-24 md:w-24"
        />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-[3px] border-[#00ACC1] bg-[#e0f4f7] text-2xl font-semibold text-[#00808f] md:h-24 md:w-24 md:text-3xl">
          {name?.charAt(0) || "מ"}
        </div>
      )}

      <div className="min-w-0">
        <h1 className="m-0 text-[28px] font-bold leading-[1.1] text-[#25383D] md:text-[38px]">שלום, {name}</h1>
        <p className="mt-1.5 text-[15px] text-[#5d7378] md:text-base">פניות זמינות להרצאות</p>
      </div>

      <div className="flex gap-4 md:mr-auto">
        <Stat value={pendingCount} label="ממתינות לזמינות" />
        <Stat value={awaitingCount} label="ממתינות לשיבוץ" />
      </div>
    </motion.header>
  );
}

function Stat({ value, label }) {
  return (
    <div className="min-w-[90px] rounded-xl bg-[#EEF4F4] px-6 py-3.5 text-center">
      <motion.b key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="block text-[30px] font-bold leading-[1.1] text-[#00ACC1]">
        {value}
      </motion.b>
      <span className="text-[13px] text-[#5d7378]">{label}</span>
    </div>
  );
}

export default RequestsHeader;