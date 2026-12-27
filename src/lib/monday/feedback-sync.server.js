// משוב לקוח שנשלח מהטופס במערכת → פריט חדש בבורד «משובים הרצאות» במאנדי, עם התמונות והסרטונים,
// ועדכון עם הדירוג וקישור על פריט ההרצאה בבורד «מכירת הרצאות».
// המשוב נשמר קודם במערכת. אם הכתיבה למאנדי נכשלה, השגיאה נרשמת על המשוב וניר יכול לשלוח שוב — שום תשובה לא הולכת לאיבוד.
// כל שלב נרשם על המשוב (monday_item_id, monday_note_posted, media[].in_monday), כך ששליחה חוזרת לא יוצרת כפילויות.
import {
  addFileToColumn, createBoardItem, getBoardItem, getBoardMeta, itemUpdateTexts, listBoardItemsFull, mondayConfigured, postItemUpdate, updateBoardItem,
} from "@/lib/monday/client.server";
import { FEEDBACK_BOARD_ID, FEEDBACK_GROUP_TITLE, SALES_BOARD_ID, mondayItemUrl } from "@/lib/monday/boards";
import { feedbackColumnsOf, feedbackItemOf, feedbackNoteOf, lectureNoteOf } from "@/lib/monday/feedback-map";
import { normName } from "@/lib/monday/sales-map";
import { answersFromComment, mediaOf } from "@/lib/feedback-questions";

// טבלה ישנה ב-Base44 (בלי עמודה לכל שאלה ובלי media): התשובות והקבצים נלקחים מהעותק שבהערה (comment).
function filledFromComment(row) {
  const parsed = answersFromComment(row.comment);
  const blank = (v) => v === undefined || v === null || String(v).trim() === "";
  const out = { ...row, media: mediaOf(row) };
  for (const [k, v] of Object.entries(parsed.answers)) if (blank(out[k])) out[k] = v;
  if (blank(out.attendees_count) && parsed.attendees != null) out.attendees_count = parsed.attendees;
  if (blank(out.filler_name) && parsed.fillerName) out.filler_name = parsed.fillerName;
  return out;
}

const CLAIM_MS = 2 * 60 * 1000;
const errText = (error) => String(error?.message || error || "שגיאה לא ידועה").slice(0, 500);

async function fileOf(service, media) {
  const res = await service.integrations.Core.CreateFileSignedUrl({ file_uri: media.uri, expires_in: 600 });
  if (!res?.signed_url) throw new Error("לא נמצא קישור לקובץ");
  const download = await fetch(res.signed_url);
  if (!download.ok) throw new Error(`הורדת הקובץ נכשלה (${download.status})`);
  return new Blob([await download.arrayBuffer()], { type: media.type || "application/octet-stream" });
}

// הפריט שכבר נוצר בבורד למשוב הזה — לפי שם המוסד, תאריך ההרצאה והדירוג.
// כך שליחה חוזרת לא יוצרת שורה כפולה גם כשהטבלה ב-Base44 לא שמרה את monday_item_id (עמודה שעוד לא קיימת בה).
function existingItemOf(items, meta, mapped, f) {
  const columns = feedbackColumnsOf(meta);
  const valueOf = (item, column) => {
    if (!column) return null;
    const cell = (item.column_values || []).find((c) => c.id === column.id);
    try {
      return cell?.value ? JSON.parse(cell.value) : null;
    } catch {
      return null;
    }
  };
  const date = String(f.lecture_date || "").slice(0, 10);
  const rating = Number(f.rating) || null;
  return items.find((item) => {
    if (normName(item.name) !== normName(mapped.name)) return false;
    if (columns.lecture_date && date && valueOf(item, columns.lecture_date)?.date !== date) return false;
    if (columns.rating?.type === "rating" && rating && Number(valueOf(item, columns.rating)?.rating) !== rating) return false;
    return true;
  }) || null;
}

// הטקסט שמאנדי מציג לערך שנכתב — כדי לא לכתוב שוב ערך שכבר נמצא בפריט.
function shownText(value, type) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (type === "rating") return String(value.rating ?? "");
  if (type === "date") return String(value.date ?? "");
  if (value.label) return String(value.label);
  if (Array.isArray(value.labels)) return value.labels.join(", ");
  return String(value.text ?? "");
}
function changedValues(item, values, meta) {
  const typeOf = new Map((meta.columns || []).map((c) => [c.id, c.type]));
  const out = {};
  for (const [id, value] of Object.entries(values)) {
    const cell = (item.column_values || []).find((c) => c.id === id);
    const type = typeOf.get(id);
    let current = String(cell?.text ?? "").trim();
    if (type === "rating" || type === "date") {
      try {
        current = shownText(JSON.parse(cell?.value || "null"), type);
      } catch {
        current = "";
      }
    }
    if (current !== shownText(value, type).trim()) out[id] = value;
  }
  return out;
}

// שמות הקבצים שכבר בעמודת הקבצים של הפריט.
function fileNamesOf(item, column) {
  const cell = column ? (item?.column_values || []).find((c) => c.id === column.id) : null;
  try {
    return new Set((JSON.parse(cell?.value || "{}")?.files || []).map((x) => String(x?.name || "")));
  } catch {
    return new Set();
  }
}

// files: false — רק הפריט והעדכון (מהיר, בזמן שליחת הטופס). הקבצים עולים בקריאה נפרדת.
// התשובות נלקחות גם מעותק ההערה (comment) כשהשדות שלהן ריקים — טבלה ישנה ב-Base44.
// items: פריטי הבורד שכבר נטענו (ניסיון חוזר על כמה משובים — טעינה אחת).
export async function pushFeedbackToMonday(service, feedbackId, { files = true, now = Date.now(), items = null } = {}) {
  if (!mondayConfigured()) return { ok: false, skipped: true, message: "מאנדי לא מחובר" };
  const row = await service.entities.LectureFeedback.get(feedbackId).catch(() => null);
  if (!row) return { ok: false, message: "המשוב לא נמצא" };
  if (!row.submitted_at) return { ok: false, message: "המשוב עוד לא נשלח" };
  const f = filledFromComment(row);

  const pendingFiles = (f.media || []).filter((m) => !m.in_monday);
  const done = f.monday_item_id && f.monday_note_posted && (!files || !pendingFiles.length);
  if (done) return { ok: true, itemId: f.monday_item_id, already: true };
  // שתי שליחות במקביל (הטופס וכפתור של ניר) — רק הראשונה כותבת.
  if (f.monday_claim_at && now - Date.parse(f.monday_claim_at) < CLAIM_MS) return { ok: false, busy: true, message: "השליחה למאנדי כבר בתהליך" };
  await service.entities.LectureFeedback.update(f.id, { monday_claim_at: new Date(now).toISOString() });

  const patch = { monday_claim_at: null };
  const problems = [];
  try {
    let itemId = f.monday_item_id || null;
    const meta = await getBoardMeta(FEEDBACK_BOARD_ID);
    const mapped = feedbackItemOf(f, meta);
    let item = null;
    if (!itemId) {
      item = existingItemOf(items || (await listBoardItemsFull(FEEDBACK_BOARD_ID)), meta, mapped, f);
      if (item) {
        // כבר נשלח בעבר: משלימים בפריט הקיים רק עמודות שחסרות או שונות, במקום ליצור שורה חדשה.
        itemId = String(item.id);
        const changed = changedValues(item, mapped.values, meta);
        if (Object.keys(changed).length) await updateBoardItem(FEEDBACK_BOARD_ID, itemId, changed);
      } else {
        const group = meta.groups.find((g) => g.title.trim() === FEEDBACK_GROUP_TITLE);
        itemId = await createBoardItem(FEEDBACK_BOARD_ID, mapped.name, mapped.values, { groupId: group?.id });
        const note = feedbackNoteOf(f, mapped);
        if (note) await postItemUpdate(FEEDBACK_BOARD_ID, itemId, note).catch((e) => problems.push(errText(e)));
      }
      patch.monday_item_id = itemId;
      // נשמר מיד — כדי שכישלון בהמשך לא ייצור פריט שני בשליחה הבאה.
      await service.entities.LectureFeedback.update(f.id, { monday_item_id: itemId });
    }

    if (!f.monday_note_posted) {
      const opp = await service.entities.Opportunity.get(f.opportunity_id).catch(() => null);
      if (opp?.monday_item_id) {
        const url = mondayItemUrl(FEEDBACK_BOARD_ID, itemId);
        const posted = (await itemUpdateTexts(opp.monday_item_id, 20).catch(() => [])).some((t) => t.includes(`/pulses/${itemId}`));
        if (!posted) await postItemUpdate(SALES_BOARD_ID, opp.monday_item_id, lectureNoteOf(f, url));
      }
      patch.monday_note_posted = true;
    }

    if (files && pendingFiles.length) {
      if (!mapped.fileColumn) {
        problems.push("אין בבורד עמודת קבצים — התמונות והסרטונים נשארו רק במערכת");
      } else {
        const current = item || (await getBoardItem(FEEDBACK_BOARD_ID, itemId).catch(() => null));
        const already = fileNamesOf(current, mapped.fileColumn);
        const media = [...(f.media || [])];
        for (let i = 0; i < media.length; i++) {
          if (media[i].in_monday) continue;
          if (media[i].name && already.has(media[i].name)) {
            media[i] = { ...media[i], in_monday: true };
            continue;
          }
          try {
            await addFileToColumn(FEEDBACK_BOARD_ID, itemId, mapped.fileColumn.id, await fileOf(service, media[i]), media[i].name);
            media[i] = { ...media[i], in_monday: true };
          } catch (error) {
            problems.push(`${media[i].name || "קובץ"}: ${errText(error)}`);
          }
        }
        patch.media = media;
      }
    }

    patch.monday_error = problems.length ? problems.join(" · ").slice(0, 1000) : null;
    if (!problems.length) patch.monday_synced_at = new Date(now).toISOString();
    await service.entities.LectureFeedback.update(f.id, patch);
    return problems.length ? { ok: false, itemId, message: patch.monday_error } : { ok: true, itemId };
  } catch (error) {
    patch.monday_error = errText(error);
    await service.entities.LectureFeedback.update(f.id, patch).catch(() => null);
    return { ok: false, message: patch.monday_error };
  }
}

// ניסיון חוזר אוטומטי: משובים מהימים האחרונים שעוד לא סומנו כנשלחו למאנדי.
// בטבלה בלי עמודות המעקב כל משוב נבדק שוב, אבל הזיהוי לפי הבורד מונע שורות כפולות.
export async function retryRecentFeedback(service, { days = 3, now = Date.now() } = {}) {
  if (!mondayConfigured()) return { checked: 0, sent: 0, failed: [] };
  const since = now - days * 24 * 60 * 60 * 1000;
  const rows = await service.entities.LectureFeedback.filter({}, { sort: "-updated_date", limit: 50 });
  const due = (Array.isArray(rows) ? rows : rows?.items || [])
    .filter((f) => f.submitted_at && Date.parse(f.submitted_at) >= since && !f.monday_synced_at);
  const stats = { checked: due.length, sent: 0, failed: [] };
  if (!due.length) return stats;
  const items = await listBoardItemsFull(FEEDBACK_BOARD_ID);
  for (const f of due) {
    const res = await pushFeedbackToMonday(service, f.id, { files: true, now, items });
    if (res.ok) stats.sent += 1;
    else if (!res.busy) stats.failed.push({ id: f.id, message: res.message });
  }
  return stats;
}
