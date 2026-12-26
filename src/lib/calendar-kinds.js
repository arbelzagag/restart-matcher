import { CalendarCheck, Send, CircleDashed, History } from "lucide-react";

// סוגי האירועים בלוח — צבע ואייקון קבועים לכל סוג. past — הרצאה שלי שהתקיימה, באפור (הכלל: lecture-phase.js).
export const KINDS = {
  assigned: {
    label: "נקבעה",
    icon: CalendarCheck,
    chip: "bg-[#e7f5ee] text-[#166a4b] border-[#bfe3d1]",
    fill: "bg-[#dff1e8] text-[#166a4b]",
    dot: "bg-[#1a7f5a]",
    bar: "border-r-[#1a7f5a]",
  },
  available: {
    label: "זמין · ממתין לאישור",
    icon: Send,
    chip: "bg-[#e6effc] text-[#1f4f9c] border-[#bcd2f3]",
    fill: "bg-[#dde9fb] text-[#1f4f9c]",
    dot: "bg-[#2f6fd6]",
    bar: "border-r-[#2f6fd6]",
  },
  pending: {
    label: "טרם עדכנת זמינות",
    icon: CircleDashed,
    chip: "bg-[#fff3de] text-[#8a5a00] border-[#f0d9a8]",
    fill: "bg-[#fbeccd] text-[#8a5a00]",
    dot: "bg-[#d99a1e]",
    bar: "border-r-[#d99a1e]",
  },

  past: {
    label: "הרצאה שעברה",
    icon: History,
    chip: "bg-[#eef2f3] text-[#5d7378] border-[#d5e0e2]",
    fill: "bg-[#e9eeef] text-[#5d7378]",
    dot: "bg-[#8a9ca0]",
    bar: "border-r-[#a3b3b6]",
  },
};

export const KIND_ORDER = ["assigned", "available", "pending", "past"];