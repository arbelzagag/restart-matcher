// ── ריצה ברקע מכל מסך (רכיב זמני, 29.12): משיכה מ-n8n כל 15 שניות והסנכרון הרגיל כל 5 דקות, למנהל מחובר. ──
// לא מציג כלום. ההסבר, ההגדרות והלולאה: lib/monday/background. להסרה כשה-webhook האמיתי יעלה (הרשימה שם).
import { useEffect } from "react";
import { startBackground } from "@/lib/monday/background";
import { mondayBackgroundPoll, mondayBackgroundTick } from "@/lib/monday-background-fns";

export default function MondayBackgroundSync() {
  useEffect(() => startBackground({ poll: () => mondayBackgroundPoll(), tick: () => mondayBackgroundTick() }), []);
  return null;
}
