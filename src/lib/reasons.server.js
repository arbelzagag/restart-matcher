// רשימות הסיבות השמורות (AppSetting), או ברירת המחדל. קריאה בצד השרת בלבד.
import { sanitizeReasons } from "@/lib/answer-reasons";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export async function loadReasons(service, kind) {
  const [row] = rowsOf(await service.entities.AppSetting.filter({ key: kind }, { limit: 1 }).catch(() => []));
  return sanitizeReasons(kind, row?.reason_options);
}
