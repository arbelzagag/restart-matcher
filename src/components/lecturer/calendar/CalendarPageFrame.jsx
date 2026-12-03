import CalendarViewTabs from "@/components/lecturer/calendar/CalendarViewTabs";

// מסגרת משותפת לשתי התצוגות של לוח ההרצאות: כותרת, לשוניות ותוכן.
export default function CalendarPageFrame({ active, children }) {
  return (
    <div className="min-h-screen bg-[#EEF4F4] px-5 py-8 md:px-10 md:py-10 lg:px-16">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-5">
          <h1 className="m-0 text-[28px] font-bold text-[#25383D] md:text-[34px]">לוח הרצאות</h1>
          <p className="mt-1 text-[#5d7378]">ההרצאות שנקבעו לך והפניות הפתוחות, לפי תאריך.</p>
        </header>
        <CalendarViewTabs active={active} />
        {children}
      </div>
    </div>
  );
}