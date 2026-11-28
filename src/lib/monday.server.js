import { secrets } from "base44:runtime";

// שכבת האינטגרציה המרכזית ל־Monday. כל קריאות ה־API ומפתח ה־API נשארים כאן
// בצד השרת בלבד. המפתח נקרא מהסוד monday_api-key דרך base44:runtime.
// שגיאות נאספות כאובייקט אבחון מובנה (diagnostic) שמועבר הלאה למסך הניהול,
// כדי שאפשר יהיה להעתיק ולשתף אותו — בלי לחשוף את המפתח.

const MONDAY_API_URL = "https://api.monday.com/v2";
const MAX_BODY_SNIPPET = 1500;

function getApiKey() {
  const key = secrets.get("monday_api-key");
  if (!key) {
    throw withDiagnostic({ source: "config", status: null, message: "חסר סוד monday_api-key. הגדר אותו בדף Secrets של האפליקציה." });
  }
  return key;
}

// בונה שגיאה שנושאת מידע אבחוני מובנה תחת err.diagnostic.
function withDiagnostic(d) {
  const err = new Error(d.message);
  err.diagnostic = { ...d, at: new Date().toISOString() };
  return err;
}

// שולף מידע מגבלת קצב מכותרות התגובה של Monday, אם קיים.
function readRateLimit(headers) {
  const remaining = headers.get("x-rate-limit-remaining");
  const limit = headers.get("x-rate-limit-limit");
  const reset = headers.get("x-rate-limit-reset");
  if (!remaining && !limit) return null;
  return { remaining, limit, reset };
}

// קריאת GraphQL יחידה. מחזירה { data, rateLimit, retryAfter }.
// לא מנסה שוב אוטומטית — ניסיון חוזר עלול להחמיר 429.
export async function mondayGraphQL(query, variables = {}, stage = "discovery") {
  const key = getApiKey();

  let res;
  try {
    res = await fetch(MONDAY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: key,
        "API-Version": "2026-10",
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch (e) {
    throw withDiagnostic({ source: "network", status: null, message: `נכשל חיבור רשת ל־Monday: ${e.message || e}`, stage });
  }

  const rateLimit = readRateLimit(res.headers);
  const retryAfter = res.headers.get("retry-after");

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw withDiagnostic({
      source: "http",
      status: res.status,
      message: `Monday API החזיר ${res.status} ${res.statusText || ""}`.trim(),
      stage,
      body: (text || "").slice(0, MAX_BODY_SNIPPET),
      retryAfter,
      rateLimit,
    });
  }

  const json = await res.json().catch(() => null);
  if (!json) {
    throw withDiagnostic({ source: "http", status: res.status, message: "תגובה לא תקינה (JSON)", stage, rateLimit, retryAfter });
  }

  if (json.errors && json.errors.length) {
    const messages = json.errors.map((e) => e.message || String(e));
    throw withDiagnostic({
      source: "graphql",
      status: res.status,
      message: messages.join("; "),
      stage,
      graphqlErrors: messages,
      rateLimit,
      retryAfter,
    });
  }

  return { data: json.data, rateLimit, retryAfter };
}

// מפה בין שמות לוחות נפוצים לבין תפקידם ב־Drop 1 ובלוחות המקושרים. הצוות יאשר את המיפוי
// לאחר הגילוי; כאן רק מסומן התפקיד להצגה במסך הניהול.
const DROP1_NAMES = ["מרצים", "הרצאות", "מכירת הרצאות"];
const LINKED_NAMES = ["תשלומים", "לקוחות", "accounts", "גבייה", "לידים"];

function matchBoardRole(name) {
  const lower = (name || "").trim().toLowerCase();
  if (DROP1_NAMES.some((n) => lower.includes(n.toLowerCase()))) return "drop1";
  if (LINKED_NAMES.some((n) => lower.includes(n.toLowerCase()))) return "linked";
  return "other";
}

// פירוק settings (אובייקט JSON ישירות מה-API החדש, החל מ-2025-10) למידע שמעניין אותנו להצגה.
// בגרסאות ישנות היה settings_str (מחרוזת JSON) — עכשיו settings מחזיר אובייקט.
function parseColumnSettings(type, settings) {
  if (!settings || typeof settings !== "object") return null;
  const parsed = settings;

  if (type === "color" || type === "status") {
    const labels = parsed.labels || {};
    return { labels: Object.values(labels).filter(Boolean) };
  }
  if (type === "board_relation") {
    // גרסה חדשה: boardIds (camelCase, מערך מספרים). גרסה ישנה: board_ids (snake_case).
    const boardIds = parsed.boardIds || parsed.board_ids || parsed.boards_ids || (parsed.displayedBoardId ? [parsed.displayedBoardId] : []);
    return { linkedBoardIds: boardIds.map(String) };
  }
  if (type === "mirror") {
    return { mirrorColumnId: parsed.mirror_column_id || null };
  }
  if (type === "dependency") {
    return { dependency: true };
  }
  return null;
}

// גילוי מלא: חשבון, כל הלוחות הנגישים, עמודותיהם, טיפוסים, ערכי סטטוס, וקשרים בין לוחות.
// בהצלחה מחזירה { connected, account, boards, rateLimit }.
// בכשל זורקת שגיאה עם diagnostic — מטופלת בפונקציית השרת.
export async function discoverMonday() {
  // תיקון קריטי: variables חייב להיות אובייקט (לא מחרוזת), אחרת Monday דוחה כ-INVALID_GRAPHQL_REQUEST.
  // settings_str הוסר ב-2025-10; השדה החדש settings מחזיר JSON ישירות.
  const { data, rateLimit, retryAfter } = await mondayGraphQL(`
    query {
      me { name email }
      boards(limit: 500) {
        id
        name
        board_kind
        state
        items_count
        columns { id title type settings }
      }
    }
  `, {}, "discovery");

  const account = { name: data?.me?.name || "", user: data?.me?.email || "" };
  const boards = (data?.boards || []).map((b) => {
    const role = matchBoardRole(b.name);
    const columns = (b.columns || []).map((c) => {
      const settings = parseColumnSettings(c.type, c.settings);
      return { id: c.id, title: c.title, type: c.type, settings };
    });
    const relations = columns
      .filter((c) => c.type === "board_relation" && c.settings?.linkedBoardIds?.length)
      .map((c) => ({
        column: c.id,
        columnTitle: c.title,
        linkedBoardIds: c.settings.linkedBoardIds,
        direction: `${b.name} ← קישור`,
      }));
    return {
      id: String(b.id),
      name: b.name,
      kind: b.board_kind,
      state: b.state,
      item_count: b.items_count ?? 0,
      accessible: true,
      role,
      columns,
      relations,
    };
  });

  const boardNameById = new Map(boards.map((b) => [b.id, b.name]));
  boards.forEach((b) => {
    b.relations = b.relations.map((r) => ({
      ...r,
      toBoardId: r.linkedBoardIds[0] || "",
      toBoardName: boardNameById.get(r.linkedBoardIds[0]) || "(לוח לא נגיש)",
      direction: `${b.name} → ${boardNameById.get(r.linkedBoardIds[0]) || "?"}`,
    }));
  });

  return { connected: true, account, discoveredAt: new Date().toISOString(), boards, rateLimit, retryAfter };
}