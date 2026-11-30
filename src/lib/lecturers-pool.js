import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { lecturers } from "@/lib/sample-data";
import { LECTURER_STAGES, toLabel } from "@/lib/lecturer-enums";

const byRank = (list) => [...list].sort((a, b) => b.lecturesDone - a.lecturesDone);

const applyRecord = (base, record) => ({
  ...base,
  name: record.full_name || base.name,
  phone: record.phone || base.phone,
  email: record.email || base.email,
  lecturesDone: record.lectures_done ?? base.lecturesDone,
  rating: record.rating ?? base.rating,
  stage: record.lecturer_stage ? toLabel(LECTURER_STAGES, record.lecturer_stage) : base.stage,
  topics: record.topics?.length ? record.topics : base.topics,
});

// ממזג את רשומות ה-Lecturer המרכזיות אל תוך מאגר המרצים,
// כך ששינוי שם/טלפון/אימייל בפרופיל מופיע גם כאן.
export function mergePool(rows) {
  const remaining = [...rows];

  const merged = lecturers.map((l) => {
    const idx = remaining.findIndex((r) => r.full_name === l.name);
    if (idx === -1) return l;
    const [record] = remaining.splice(idx, 1);
    return applyRecord(l, record);
  });

  const extra = remaining
    .filter((r) => r.full_name)
    .map((r) => ({
      id: `db-${r.id}`,
      name: r.full_name,
      phone: r.phone || "",
      email: r.email || "",
      lecturesDone: r.lectures_done || 0,
      rating: r.rating || 0,
      stage: r.lecturer_stage ? toLabel(LECTURER_STAGES, r.lecturer_stage) : "מרצה",
      topics: r.topics || [],
    }));

  return byRank([...merged, ...extra]);
}

export function useLecturersPool() {
  const [list, setList] = useState(() => byRank(lecturers));

  useEffect(() => {
    let active = true;
    base44.entities.Lecturer.list()
      .then((rows) => {
        if (active) setList(mergePool(Array.isArray(rows) ? rows : rows?.items || []));
      })
      .catch(() => {
        // ללא הרשאת קריאה — נשארים עם המאגר המקומי
      });
    return () => {
      active = false;
    };
  }, []);

  return list;
}