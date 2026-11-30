import { useOpportunityStore } from "@/lib/opportunityStore";

// מאגר המרצים — מהשרת, עם מספר הרצאות, דירוג ונושאים מחושבים. מדורג לפי כמות הרצאות.
export function useLecturersPool() {
  const { lecturers } = useOpportunityStore();
  return [...lecturers].sort((a, b) => b.lecturesDone - a.lecturesDone);
}