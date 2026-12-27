// משוב לקוח שנשלח מהטופס במערכת → פריט חדש בבורד «משובים הרצאות» במאנדי, עם התמונות והסרטונים,
// ועדכון עם הדירוג וקישור על פריט ההרצאה בבורד «מכירת הרצאות».
// המשוב נשמר קודם במערכת. אם הכתיבה למאנדי נכשלה, השגיאה נרשמת על המשוב וניר יכול לשלוח שוב — שום תשובה לא הולכת לאיבוד.
// כל שלב נרשם על המשוב (monday_item_id, monday_note_posted, media[].in_monday), כך ששליחה חוזרת לא יוצרת כפילויות.
import {
  addFileToColumn, createBoardItem, getBoardMeta, mondayConfigured, postItemUpdate,
} from "@/lib/monday/client.server";
import { FEEDBACK_BOARD_ID, FEEDBACK_GROUP_TITLE, SALES_BOARD_ID, mondayItemUrl } from "@/lib/monday/boards";
import { feedbackItemOf, feedbackNoteOf, lectureNoteOf } from "@/lib/monday/feedback-map";

const CLAIM_MS = 2 * 60 * 1000;
const errText = (error) => String(error?.message || error || "שגיאה לא ידועה").slice(0, 500);

async function fileOf(service, media) {
  const res = await service.integrations.Core.CreateFileSignedUrl({ file_uri: media.uri, expires_in: 600 });
  if (!res?.signed_url) throw new Error("לא נמצא קישור לקובץ");
  const download = await fetch(res.signed_url);
  if (!download.ok) throw new Error(`הורדת הקובץ נכשלה (${download.status})`);
  return new Blob([await download.arrayBuffer()], { type: media.type || "application/octet-stream" });
}

// files: false — רק הפריט והעדכון (מהיר, בזמן שליחת הטופס). הקבצים עולים בקריאה נפרדת.
export async function pushFeedbackToMonday(service, feedbackId, { files = true, now = Date.now() } = {}) {
  if (!mondayConfigured()) return { ok: false, skipped: true, message: "מאנדי לא מחובר" };
  let f = await service.entities.LectureFeedback.get(feedbackId).catch(() => null);
  if (!f) return { ok: false, message: "המשוב לא נמצא" };
  if (!f.submitted_at) return { ok: false, message: "המשוב עוד לא נשלח" };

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
    if (!itemId) {
      const group = meta.groups.find((g) => g.title.trim() === FEEDBACK_GROUP_TITLE);
      itemId = await createBoardItem(FEEDBACK_BOARD_ID, mapped.name, mapped.values, { groupId: group?.id });
      patch.monday_item_id = itemId;
      // נשמר מיד — כדי שכישלון בהמשך לא ייצור פריט שני בשליחה הבאה.
      await service.entities.LectureFeedback.update(f.id, { monday_item_id: itemId });
      const note = feedbackNoteOf(f, mapped);
      if (note) await postItemUpdate(FEEDBACK_BOARD_ID, itemId, note).catch((e) => problems.push(errText(e)));
    }

    if (!f.monday_note_posted) {
      const opp = await service.entities.Opportunity.get(f.opportunity_id).catch(() => null);
      if (opp?.monday_item_id) {
        await postItemUpdate(SALES_BOARD_ID, opp.monday_item_id, lectureNoteOf(f, mondayItemUrl(FEEDBACK_BOARD_ID, itemId)));
      }
      patch.monday_note_posted = true;
    }

    if (files && pendingFiles.length) {
      if (!mapped.fileColumn) {
        problems.push("אין בבורד עמודת קבצים — התמונות והסרטונים נשארו רק במערכת");
      } else {
        const media = [...(f.media || [])];
        for (let i = 0; i < media.length; i++) {
          if (media[i].in_monday) continue;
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
