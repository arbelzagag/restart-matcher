import { CalendarCheck, Send, CircleDashed } from "lucide-react";

// שלושת סוגי האירועים בלוח — צבע ואייקון קבועים לכל סוג.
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
};

export const KIND_ORDER = ["assigned", "available", "pending"];