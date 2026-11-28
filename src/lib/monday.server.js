import { secrets } from "base44:runtime";

// שכבת האינטגרציה המרכזית ל־Monday. כל קריאות ה־API ומפתח ה־API נשארים כאן
// בצד השרת בלבד. המפתח נקרא מהסוד monday_api-key דרך base44:runtime.

const MONDAY_API_URL = "https://api.monday.com/v2";

function getApiKey() {
  const key = secrets.get("monday_api-key");
  if (!key) {
    throw Object.assign(new Error("חסר סוד monday_api-key. הגדר אותו בדף Secrets."), { code: "MISSING_KEY" });
  }
  return key;
}

async function mondayGraphQL(query, variables = {}) {
  const key = getApiKey();
  const res = await fetch(MONDAY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: key,
      "API-Version": "2024-01",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(new Error(`Monday API החזיר ${res.status}`), { status: res.status, detail: text.slice(0, 300) });
  }

  const json = await res.json();
  if (json.errors && json.errors.length) {
    throw Object.assign(new Error(json.errors.map((e) => e.message).join("; ")), { code: "MONDAY_GRAPHQL_ERROR" });
  }
  return json.data;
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

// פירוק settings_str (מחרוזת JSON של Monday) למידע שמעניין אותנו להצגה.
function parseColumnSettings(type, settingsStr) {
  if (!settingsStr) return null;
  let parsed;
  try {
    parsed = JSON.parse(settingsStr);
  } catch {
    return null;
  }

  if (type === "color" || type === "status") {
    const labels = parsed.labels || {};
    return { labels: Object.values(labels).filter(Boolean) };
  }
  if (type === "board_relation") {
    // עמודת לוח מקושר — נשלוף את מזהי הלוחות המקושרים.
    const boardIds = parsed.board_ids || parsed.boards_ids || (parsed.displayedBoardId ? [parsed.displayedBoardId] : []);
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
export async function discoverMonday() {
  const data = await mondayGraphQL(`
    query {
      me { name email }
      boards(limit: 500) {
        id
        name
        board_kind
        state
        items_count
        columns { id title type settings_str }
      }
    }
  `);

  const account = { name: data?.me?.name || "", user: data?.me?.email || "" };
  const boards = (data?.boards || []).map((b) => {
    const role = matchBoardRole(b.name);
    const columns = (b.columns || []).map((c) => {
      const settings = parseColumnSettings(c.type, c.settings_str);
      return {
        id: c.id,
        title: c.title,
        type: c.type,
        settings,
      };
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

  // מזהה שמות לוחות מקושרים לפי מזהה, להצגת קשרים קריאה.
  const boardNameById = new Map(boards.map((b) => [b.id, b.name]));
  boards.forEach((b) => {
    b.relations = b.relations.map((r) => ({
      ...r,
      toBoardId: r.linkedBoardIds[0] || "",
      toBoardName: boardNameById.get(r.linkedBoardIds[0]) || "(לוח לא נגיש)",
      direction: `${b.name} → ${boardNameById.get(r.linkedBoardIds[0]) || "?"}`,
    }));
  });

  return { connected: true, account, discoveredAt: new Date().toISOString(), boards };
}

export { mondayGraphQL };