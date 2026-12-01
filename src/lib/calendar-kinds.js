import { CalendarCheck, Send, CircleDashed } from "lucide-react";

// שלושת סוגי האירועים בלוח — צבע ואייקון קבועים לכל סוג.
export const KINDS = {
  assigned: {
    label: "נקבעה",
    icon: CalendarCheck,
    chip: "bg-[#e7f5ee] text-[#166a4b] border-[#bfe3d1]",
    dot: "bg-[#1a7f5a]",
    bar: "border-r-[#1a7f5a]",
  },
  available: {
    label: "שלחת זמינות",
    icon: Send,
    chip: "bg-[#e0f4f7] text-[#00707a] border-[#b5e2e8]",
    dot: "bg-[#00ACC1]",
    bar: "border-r-[#00ACC1]",
  },
  pending: {
    label: "טרם עדכנת זמינות",
    icon: CircleDashed,
    chip: "bg-[#fff3de] text-[#8a5a00] border-[#f0d9a8]",
    dot: "bg-[#d99a1e]",
    bar: "border-r-[#d99a1e]",
  },
};

export const KIND_ORDER = ["assigned", "available", "pending"];