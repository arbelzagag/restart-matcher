// ── כלי פיתוח: דוח צל לבורד המרצים. קריאה בלבד — מחשב מה הסנכרון היה עושה, בלי לכתוב. ──
// הכללים הם ההחלטות במסמך: שלב מרצה לפי החלטה 3, שדות חובה ליצירה ב-Base44 (שם ומייל),
// Base44 קובע כשיש סתירה, ותווית מושבתת נקראת כריקה.
// מודול טהור: מקבל את הנתונים שנקראו ומחזיר דוח. אין בו גישה לרשת או למסד.
import { appPhone } from "@/lib/monday/lecturer-map";
import { emailError } from "@/lib/schema/fields";

export const LECTURER_COLUMNS = {
  stage: "color_mm1ag645",
  email: "email_mm15yz7y",
  phone: "phonevwhqmkrh",
  link: "link_mma9y5ft",
};
export const LECTURER_COLUMN_IDS = Object.values(LECTURER_COLUMNS);

// החלטה 3: תווית ב"שלב מרצה" ← שלב ב-Base44. "עובדים על מצגת + הרחבת הרצאה" נקרא כבקליטה.
export const STAGE_OF_LABEL = {
  "מוכן": "active",
  "מחכה לקליטת מרצים": "onboarding",
  "עובדים על מצגת + הרחבת הרצאה": "onboarding",
  "לא פעיל": "inactive",
};
// הכיוון ההפוך: שלב ב-Base44 ← התווית שנכתבת ב-Monday.
export const LABEL_OF_STAGE = { active: "מוכן", onboarding: "מחכה לקליטת מרצים", inactive: "לא פעיל" };
const STAGE_HE = { active: "פעיל", onboarding: "בקליטה", inactive: "לא פעיל" };

export const LECTURER_FIELDS = ["full_name", "email", "phone", "lecturer_stage"];
// מרצה שנוצר מ-Monday בלי שלב נכנס כלא פעיל (ההחלטה על ברירת המחדל בבורד).
const DEFAULT_STAGE = "inactive";

const nameKey = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const emailKey = (v) => String(v ?? "").trim().toLowerCase();
const blank = (v) => v === null || v === undefined || String(v).trim() === "";

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// התוויות של עמודת סטטוס, פעילות ומושבתות, מתוך הגדרות העמודה ב-Monday.
export function labelSets(column) {
  const settings = parseJson(column?.settings_str || "{}") || {};
  const off = new Set((settings.deactivated_labels || []).map(String));
  const raw = settings.labels || {};
  const entries = Array.isArray(raw) ? raw.map((l) => [String(l.id), l.name]) : Object.entries(raw);
  const active = new Set();
  const inactive = new Set();
  for (const [id, name] of entries) {
    const label = nameKey(name);
    if (!label) continue;
    (off.has(String(id)) ? inactive : active).add(label);
  }
  return { active, inactive };
}

// מזהה הרשומה ב-Base44 מתוך הכתובת בעמודת base44 (…/lecturers/<id>).
export function recordIdFromLink(columnValue) {
  if (!columnValue) return null;
  const value = parseJson(columnValue.value || "null");
  const url = String(value?.url || columnValue.text || "");
  return url.match(/\/lecturers\/([A-Za-z0-9_-]+)/)?.[1] || null;
}

// פריט אחד מהבורד, אחרי נרמול: מה היה נכנס ל-Base44, ומה לא תקין בו.
export function readLecturerItem(item, labels) {
  const byId = Object.fromEntries((item.column_values || []).map((c) => [c.id, c]));
  const problems = [];
  const name = nameKey(item.name) || null;
  if (!name) problems.push({ code: "empty_name", field: "full_name" });

  const emailColumn = byId[LECTURER_COLUMNS.email];
  const emailRaw = String(parseJson(emailColumn?.value || "null")?.email || emailColumn?.text || "").trim();
  let email = null;
  if (emailRaw) {
    if (emailError(emailRaw)) problems.push({ code: "invalid_email", field: "email" });
    else email = emailRaw;
  }

  const phoneRaw = String(byId[LECTURER_COLUMNS.phone]?.text || "").trim();
  let phone = null;
  if (phoneRaw) {
    phone = appPhone(phoneRaw);
    if (!phone) problems.push({ code: "invalid_phone", field: "phone" });
  }

  const label = nameKey(byId[LECTURER_COLUMNS.stage]?.text);
  let stage = null;
  if (label) {
    if (labels && labels.inactive.has(label) && !labels.active.has(label)) {
      problems.push({ code: "deactivated_label", field: "lecturer_stage" });
    } else if (!STAGE_OF_LABEL[label]) {
      problems.push({ code: "unknown_label", field: "lecturer_stage" });
    } else {
      stage = STAGE_OF_LABEL[label];
    }
  }

  return {
    id: String(item.id),
    group: item.group?.title || null,
    name,
    email,
    phone,
    stage,
    linkId: recordIdFromLink(byId[LECTURER_COLUMNS.link]),
    shown: { full_name: name, email: emailRaw || null, phone: phoneRaw || null, lecturer_stage: label || null },
    problems,
  };
}

// אינדקס של המרצים ב-Base44. ערך שמופיע אצל שני מרצים לא משמש להתאמה (null).
function indexLecturers(lecturers) {
  const unique = (keyOf) => {
    const map = new Map();
    for (const l of lecturers) {
      const key = keyOf(l);
      if (key) map.set(key, map.has(key) ? null : l);
    }
    return map;
  };
  return {
    byId: new Map(lecturers.map((l) => [String(l.id), l])),
    byMondayId: unique((l) => (l.monday_item_id ? String(l.monday_item_id) : null)),
    byEmail: unique((l) => emailKey(l.email) || null),
    byPhone: unique((l) => l.phone || null),
    byName: unique((l) => nameKey(l.full_name) || null),
  };
}

// סדר ההתאמה: עמודת base44, מזהה Monday שנשמר ב-Base44, מייל, טלפון, שם ייחודי.
function findMatch(m, idx) {
  if (m.linkId) {
    const l = idx.byId.get(m.linkId);
    if (l) return { lecturer: l, by: "link" };
    m.problems.push({ code: "link_missing_record" });
  }
  const tries = [
    ["monday_id", idx.byMondayId, m.id],
    ["email", idx.byEmail, emailKey(m.email)],
    ["phone", idx.byPhone, m.phone],
    ["name", idx.byName, m.name],
  ];
  for (const [by, map, key] of tries) {
    const l = key ? map.get(key) : null;
    if (l) return { lecturer: l, by };
  }
  return null;
}

const base44Value = (l, field) => (field === "lecturer_stage" ? l.lecturer_stage || null : l[field] || null);
const mondayValue = (m, field) => ({ full_name: m.name, email: m.email, phone: m.phone, lecturer_stage: m.stage })[field] ?? null;

function sameValue(field, a, b) {
  if (field === "email") return emailKey(a) === emailKey(b);
  if (field === "full_name") return nameKey(a) === nameKey(b);
  return (a || null) === (b || null);
}

const shownBase44 = (l, field) => (field === "lecturer_stage" ? STAGE_HE[l.lecturer_stage] || null : l[field] || null);

// שדה אחד בזוג מותאם. Base44 קובע בסתירה; שדה ריק ב-Base44 מושלם מ-Monday רק אם הערך שם תקין.
function compareField(field, m, l) {
  const mv = mondayValue(m, field);
  const bv = base44Value(l, field);
  let action = "none";
  if (!sameValue(field, mv, bv)) {
    if (!blank(bv)) action = "update_monday";
    else if (!blank(mv)) action = "fill_base44";
  }
  return { field, monday: m.shown[field], base44: shownBase44(l, field), action };
}

const countBy = (list, keyOf) => list.reduce((acc, x) => ((acc[keyOf(x)] = (acc[keyOf(x)] || 0) + 1), acc), {});

export function lecturersShadow({ items, lecturers, stageColumn }) {
  const labels = stageColumn ? labelSets(stageColumn) : null;
  const read = items.map((item) => readLecturerItem(item, labels));
  const idx = indexLecturers(lecturers);
  const itemIds = new Set(read.map((m) => m.id));

  // שלב 1: מועמד לכל פריט. שלב 2: מרצה שכמה פריטים מצביעים עליו לא מותאם לאף אחד מהם.
  const candidates = read.map((m) => ({ m, hit: findMatch(m, idx) }));
  const claims = countBy(candidates.filter((c) => c.hit), (c) => String(c.hit.lecturer.id));
  const used = new Set();
  const rows = [];

  for (const { m, hit } of candidates) {
    const base = { mondayItemId: m.id, group: m.group, name: m.name || "(בלי שם)", problems: [...m.problems] };
    if (hit && claims[String(hit.lecturer.id)] > 1) {
      rows.push({ ...base, kind: "conflict", base44Id: String(hit.lecturer.id), match: hit.by, actions: [], fields: [], problems: [...base.problems, { code: "duplicate_match" }] });
      continue;
    }
    if (hit) {
      const l = hit.lecturer;
      used.add(String(l.id));
      const fields = LECTURER_FIELDS.map((f) => compareField(f, m, l)).filter((f) => f.action !== "none");
      const actions = [];
      if (String(l.monday_item_id || "") !== m.id) actions.push(l.monday_item_id ? "relink" : "link");
      for (const a of ["update_monday", "fill_base44"]) if (fields.some((f) => f.action === a)) actions.push(a);
      const problems = [...base.problems];
      // התאמה חלשה: לפי טלפון או שם, כשבשני הצדדים יש מייל והוא שונה.
      if ((hit.by === "name" || hit.by === "phone") && m.email && l.email && emailKey(m.email) !== emailKey(l.email)) {
        problems.push({ code: "weak_match" });
      }
      rows.push({ ...base, kind: "pair", base44Id: String(l.id), match: hit.by, actions, fields, problems, changed: fields.length > 0 });
      continue;
    }
    // רק ב-Monday: נוצר מרצה ב-Base44 רק אם יש שם ומייל תקין.
    const missing = [!m.name && "full_name", !m.email && "email"].filter(Boolean);
    const create = !missing.length;
    const fields = LECTURER_FIELDS.map((field) => {
      const value = field === "lecturer_stage" ? m.stage || DEFAULT_STAGE : mondayValue(m, field);
      // פריט שלא ייווצר — בעמודת Base44 לא מוצג דבר.
      if (!create) return { field, monday: m.shown[field], base44: null, action: "none" };
      return {
        field,
        monday: m.shown[field],
        base44: field === "lecturer_stage" ? STAGE_HE[value] : value,
        action: blank(value) ? "none" : "create_base44",
        defaulted: field === "lecturer_stage" && !m.stage ? true : undefined,
      };
    });
    rows.push({
      ...base,
      kind: "monday_only",
      base44Id: null,
      match: null,
      actions: [create ? "create_base44" : "reject_create"],
      fields,
      problems: create ? base.problems : [...base.problems, { code: "missing_required", fields: missing }],
    });
  }

  // רק ב-Base44: כל מרצה שלא הותאם נדחף ל-Monday (מ-Base44 ל-Monday אין כללים עסקיים).
  const claimed = new Set(Object.keys(claims));
  for (const l of lecturers) {
    const id = String(l.id);
    if (used.has(id) || claimed.has(id)) continue;
    const problems = l.monday_item_id && !itemIds.has(String(l.monday_item_id)) ? [{ code: "previous_copy" }] : [];
    rows.push({
      kind: "base44_only",
      mondayItemId: null,
      base44Id: id,
      group: null,
      name: nameKey(l.full_name) || "(בלי שם)",
      match: null,
      actions: ["create_monday"],
      fields: LECTURER_FIELDS.map((field) => ({
        field,
        monday: field === "lecturer_stage" ? LABEL_OF_STAGE[l.lecturer_stage] || null : l[field] || null,
        base44: shownBase44(l, field),
        action: blank(base44Value(l, field)) ? "none" : "create_monday",
      })),
      problems,
    });
  }

  const pairs = rows.filter((r) => r.kind === "pair");
  const mondayOnly = rows.filter((r) => r.kind === "monday_only");
  const problemList = rows.flatMap((r) => r.problems);
  return {
    stageLabels: labels ? { active: [...labels.active], inactive: [...labels.inactive] } : null,
    summary: {
      mondayItems: read.length,
      base44Records: lecturers.length,
      matched: pairs.length,
      matchedSame: pairs.filter((r) => !r.changed).length,
      matchedChanged: pairs.filter((r) => r.changed).length,
      mondayOnly: mondayOnly.length,
      mondayOnlyCreatable: mondayOnly.filter((r) => r.actions[0] === "create_base44").length,
      mondayOnlyRejected: mondayOnly.filter((r) => r.actions[0] === "reject_create").length,
      base44Only: rows.filter((r) => r.kind === "base44_only").length,
      conflicts: rows.filter((r) => r.kind === "conflict").length,
      previousCopyLinks: lecturers.filter((l) => l.monday_item_id && !itemIds.has(String(l.monday_item_id))).length,
      byMatch: countBy(pairs, (r) => r.match),
      problems: countBy(problemList, (p) => p.code),
    },
    rows,
  };
}
