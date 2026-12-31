// ── משובים (31.12): מה שנוסף על הסנכרון הרגיל של פריט המשוב, פעם אחת לכל משוב. ההגדרות: MONDAY_FEEDBACK ב-sync/config. ──
// 1. עדכון על פריט ההרצאה בבורד ההרצאות: הדירוג וקישור לפריט המשוב.
// 2. התמונות והסרטונים שהלקוח העלה ← עמודת הקבצים של פריט המשוב, אחד אחד.
// נקרא אחרי שהפריט סונכרן ונשמר בזיכרון (run.server), ולכן תמיד יש פריט מקושר.
// מה כבר נעשה: שורה ב-MondaySyncItem עם board_key "_feedback_extras" לכל משוב, שנשמרת אחרי כל קובץ. כך עצירה באמצע
// לא מעלה קובץ פעמיים, והסנכרון לא כותב כלום ברשומת המשוב. פריט חדש למשוב (הקודם נמחק) — הקבצים עולים אליו שוב.
// תפיסה (claims.server): רק סנכרון אחד מעלה קבצים של אותו משוב בכל רגע.
// קובץ שהתהליך נעצר באמצע ההעלאה שלו (קובץ גדול מדי לשרת): הניסיון נרשם לפני ההעלאה. אחרי maxCuts פעמים מוותרים עליו,
// אחרת אותו קובץ היה עוצר את הריצה המתוזמנת שוב ושוב.
import { pushFileToItem, pushItemNote } from "@/lib/monday/client.server";
import { mediaOf } from "@/lib/feedback-questions";
import { pushTarget } from "@/lib/monday/push/config";
import { signature } from "@/lib/monday/push/plan";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { claimCreates } from "@/lib/monday/sync/claims.server";
import { MONDAY_FEEDBACK, MONDAY_SYNC } from "@/lib/monday/sync/config";

export const EXTRAS_KEY = "_feedback_extras";
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const errText = (error) => String(error?.message || error).slice(0, 300);

// { item: פריט המשוב שהקבצים עלו אליו, files: [חתימות], cuts: { חתימה: כמה פעמים נעצר באמצע }, note: פריט ההרצאה שהעדכון נכתב עליו, או null }.
function stateOf(row) {
  try {
    const s = JSON.parse(row?.memory || "{}");
    return { item: s.item || null, files: Array.isArray(s.files) ? s.files : [], cuts: s.cuts || {}, note: s.note || null };
  } catch {
    return { item: null, files: [], cuts: {}, note: null };
  }
}
// לכל משוב השורה העדכנית (שמירה כפולה במקביל לא מאבדת מידע חשוב: היא רק חוזרת על קובץ).
const newest = (rows) => {
  const map = new Map();
  for (const r of [...rows].sort((a, b) => String(a.synced_at || "").localeCompare(String(b.synced_at || "")))) map.set(String(r.record_id), r);
  return map;
};
const readRows = async (E, ids) => newest(rowsOf(await E.filter({ board_key: EXTRAS_KEY, record_id: { $in: ids } }, { limit: MONDAY_SYNC.itemRowsMax })));

// מה עוד לא נעשה במשוב הזה.
function todoOf(feedback, itemId, state, { fileColumn, lectureItem }, config) {
  const sent = new Set(state.item === itemId ? state.files : []);
  const files = config.files && fileColumn ? mediaOf(feedback).filter((m) => m.uri && !sent.has(signature([m.uri]))) : [];
  return { files, note: Boolean(config.note && lectureItem && !state.note), sent };
}

const html = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// הטקסט שהלקוח כתב נכנס לעדכון ב-Monday, שהוא HTML — ולכן הוא מנוטרל.
export function lectureNote(feedback, url) {
  const n = Math.min(5, Math.max(0, Number(feedback.rating) || 0));
  const filler = String(feedback.filler_name || "").trim().slice(0, 120);
  return `התקבל משוב מהלקוח${filler ? ` (${html(filler)})` : ""}: ${"★".repeat(n)}${"☆".repeat(5 - n)} ${n}/5<br>למשוב המלא: ${url}`;
}

// שם לקובץ ב-Monday: בלי תווים בעייתיים, ועם סיומת לפי הסוג כשאין.
export function fileNameOf(media, index) {
  const clean = String(media.name || "").replace(/[\\/:*?"<>|\r\n\t]/g, " ").trim().slice(-150) || `קובץ ${index + 1}`;
  if (/\.[A-Za-z0-9]{2,5}$/.test(clean)) return clean;
  const ext = String(media.type || "").split("/")[1]?.split(/[;+]/)[0]?.replace("quicktime", "mov").replace("jpeg", "jpg");
  return ext && /^[a-z0-9]{2,5}$/i.test(ext) ? `${clean}.${ext}` : clean;
}

async function download(service, media) {
  const res = await service.integrations.Core.CreateFileSignedUrl({ file_uri: media.uri, expires_in: 600 });
  if (!res?.signed_url) throw new Error("הקובץ לא נקרא מ-Base44");
  const file = await fetch(res.signed_url);
  if (!file.ok) throw new Error(`הקובץ לא נקרא מ-Base44 (${file.status})`);
  return file.blob();
}

// פריט ההרצאה של כל פנייה, מזיכרון הסנכרון.
async function lectureItems(E, opportunityIds) {
  const rows = rowsOf(await E.filter({ board_key: "lectures", record_id: { $in: opportunityIds } }, { limit: MONDAY_SYNC.itemRowsMax }));
  return newest(rows.filter((r) => r.item_id && r.synced_at));
}

// pairs: [{ recordId, itemId }] של בורד המשובים. מחזיר Map(משוב ← הודעת שגיאה), רק למשובים שמשהו בהם לא הושלם.
export async function feedbackExtras(service, pairs, { config = MONDAY_FEEDBACK } = {}) {
  const errors = new Map();
  const board = pushTarget("feedback");
  const itemOf = new Map((pairs || []).filter((p) => p.recordId && p.itemId).map((p) => [String(p.recordId), String(p.itemId)]));
  const ids = [...itemOf.keys()];
  if (!board?.enabled || !ids.length || !(config.files || config.note)) return errors;
  const E = service.entities[MONDAY_SYNC.itemEntity];
  const feedbacks = new Map(rowsOf(await service.entities.LectureFeedback.filter({ id: { $in: ids } }, { limit: ids.length })).filter((f) => f.submitted_at).map((f) => [String(f.id), f]));
  if (!feedbacks.size) return errors;
  const [states, lectures] = await Promise.all([readRows(E, ids), lectureItems(E, [...new Set([...feedbacks.values()].map((f) => String(f.opportunity_id)))])]);
  const placeOf = (f) => ({ fileColumn: board.fileColumn, lectureItem: lectures.get(String(f.opportunity_id))?.item_id || null });
  const pending = [...feedbacks.values()].filter((f) => {
    const t = todoOf(f, itemOf.get(String(f.id)), stateOf(states.get(String(f.id))), placeOf(f), config);
    return t.files.length || t.note;
  });
  if (!pending.length) return errors;

  const until = Date.now() + config.budgetMs;
  const claim = await claimCreates(service, EXTRAS_KEY, pending.map((f) => String(f.id)));
  // אחרי התפיסה קוראים שוב: סנכרון אחר אולי סיים בינתיים.
  const fresh = await readRows(E, pending.map((f) => String(f.id)));
  let tried = 0;
  for (const f of pending) {
    const id = String(f.id);
    if (!claim.mine.has(id)) {
      errors.set(id, config.moreText);
      continue;
    }
    try {
      const itemId = itemOf.get(id);
      let row = fresh.get(id) || null;
      const state = stateOf(row);
      const place = placeOf(f);
      const todo = todoOf(f, itemId, state, place, config);
      const next = { item: itemId, files: [...todo.sent], cuts: { ...state.cuts }, note: state.note };
      const save = async () => {
        const data = { board_key: EXTRAS_KEY, record_id: id, item_id: itemId, memory: JSON.stringify({ v: 1, ...next }), synced_at: new Date().toISOString() };
        row = row ? { ...row, ...(await E.update(row.id, data)), id: row.id } : await E.create(data);
      };
      let failed = null;
      if (todo.note) {
        try {
          const url = mondayItemUrl(board.boardId, itemId);
          await pushItemNote(pushTarget("lectures").boardId, place.lectureItem, lectureNote(f, url), `/pulses/${itemId}`);
          next.note = String(place.lectureItem);
          await save();
        } catch (error) {
          failed = `העדכון על פריט ההרצאה לא נכתב: ${errText(error)}`;
        }
      }
      let left = todo.files.length;
      for (const [i, m] of todo.files.entries()) {
        const sign = signature([m.uri]);
        const name = fileNameOf(m, i);
        if ((next.cuts[sign] || 0) >= config.maxCuts) {
          left -= 1;
          failed ||= `הקובץ "${name}" גדול מדי להעלאה אוטומטית. אפשר להוסיף אותו ידנית לפריט ב-Monday`;
          continue;
        }
        if (tried > 0 && Date.now() >= until) break;
        tried += 1;
        next.cuts[sign] = (next.cuts[sign] || 0) + 1;
        await save();
        left -= 1;
        try {
          await pushFileToItem(board.boardId, itemId, board.fileColumn, await download(service, m), name);
          next.files.push(sign);
        } catch (error) {
          // קובץ אחד שנכשל לא עוצר את השאר. הוא ינוסה שוב, כמו כל שגיאת סנכרון.
          failed ||= `הקובץ "${name}" לא עלה ל-Monday: ${errText(error)}`;
        }
        delete next.cuts[sign];
        await save();
      }
      if (left > 0) errors.set(id, `${config.moreText} (נשארו ${left})`);
      else if (failed) errors.set(id, failed);
    } catch (error) {
      errors.set(id, errText(error));
    } finally {
      await claim.release(id);
    }
  }
  return errors;
}
