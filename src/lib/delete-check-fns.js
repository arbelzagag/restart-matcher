// ── כלי פיתוח: בדיקה לפני מחיקה. למנהל בלבד, קריאה בלבד — לא מוחק ולא משנה שום רשומה. ──
// מהדפדפן מגיעה רק רשימת מזהים. הישויות והשדות שנקראים קבועים בקוד (data-cleanup/references).
// חוזרים לדפדפן רק: סוג הרשומה, השם שלה, תאריך היצירה, וכמה רשומות מצביעות עליה (עם המזהים שלהן). בלי תוכן.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { DELETABLE, MAX_IDS, REFERENCES, referenceReport } from "@/lib/data-cleanup/references";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const LIMIT = 2000;

export const checkBeforeDelete = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().regex(/^[0-9a-f]{24}$/)).min(1).max(MAX_IDS) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const ids = [...new Set(data.ids)];
    const truncated = [];
    const read = async (entity, query, key) => {
      const rows = rowsOf(await E[entity].filter(query, { limit: LIMIT }));
      if (rows.length >= LIMIT) truncated.push(key);
      return rows;
    };

    // הרשומות מהרשימה: רק מזהה, שם ותאריך יצירה.
    const types = Object.keys(DELETABLE);
    const foundLists = await Promise.all(types.map((t) => read(t, { id: { $in: ids } }, t)));
    const found = Object.fromEntries(
      types.map((t, i) => [t, foundLists[i].map((r) => ({ id: r.id, [DELETABLE[t].nameField]: r[DELETABLE[t].nameField] ?? null, created_date: r.created_date ?? null }))])
    );

    // הרשומות שמצביעות עליהן: רק מזהה ושדה ההפניה.
    const refDefs = Object.values(REFERENCES).flat();
    const refLists = await Promise.all(refDefs.map((ref) => read(ref.entity, { [ref.field]: { $in: ids } }, `${ref.entity}.${ref.field}`)));
    const refRows = Object.fromEntries(refDefs.map((ref, i) => [`${ref.entity}.${ref.field}`, refLists[i].map((r) => ({ id: r.id, [ref.field]: r[ref.field] }))]));

    return { readAt: new Date().toISOString(), truncated, ...referenceReport({ ids, found, refRows }) };
  });
