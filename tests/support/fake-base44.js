// לקוח Base44 בזיכרון: entities.X.get / filter / list / create / update / delete / deleteMany.
// מספיק כדי להריץ את שכבת השמירה (saveRecord) ואת פונקציות השרת בלי רשת ובלי נתוני אמת.
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

function matchValue(actual, cond) {
  if (cond && typeof cond === "object" && !Array.isArray(cond)) {
    return Object.entries(cond).every(([op, v]) => {
      switch (op) {
        case "$ne": return !same(actual, v);
        case "$in": return v.some((x) => (Array.isArray(actual) ? actual.includes(x) : same(actual, x)));
        case "$nin": return !v.some((x) => (Array.isArray(actual) ? actual.includes(x) : same(actual, x)));
        case "$exists": return v ? actual !== undefined && actual !== null : actual === undefined || actual === null;
        case "$gte": return actual != null && actual >= v;
        case "$gt": return actual != null && actual > v;
        case "$lte": return actual != null && actual <= v;
        case "$lt": return actual != null && actual < v;
        case "$regex": return new RegExp(v, cond.$options || "").test(String(actual ?? ""));
        case "$options": return true;
        default: throw new Error(`fake-base44: unsupported operator ${op}`);
      }
    });
  }
  if (Array.isArray(actual) && !Array.isArray(cond)) return actual.includes(cond);
  return same(actual, cond);
}

export function matches(record, query = {}) {
  return Object.entries(query || {}).every(([key, cond]) => {
    if (key === "$or") return cond.some((q) => matches(record, q));
    if (key === "$and") return cond.every((q) => matches(record, q));
    return matchValue(record[key], cond);
  });
}

function sortRows(rows, sort) {
  if (!sort) return rows;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  return [...rows].sort((a, b) => {
    const x = a[field] ?? "";
    const y = b[field] ?? "";
    return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1);
  });
}

const optsOf = (sortOrOpts, limit) =>
  typeof sortOrOpts === "object" && sortOrOpts !== null ? sortOrOpts : { sort: sortOrOpts, limit };

export function createFakeBase44(seed = {}) {
  const tables = new Map();
  let seq = 0;
  let clock = Date.parse("2026-01-01T00:00:00Z");
  const table = (name) => {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name);
  };
  const failures = new Map();
  // שדות שהמסד ״לא מכיר״ — נבלעים בשקט בכתיבה, כמו ב-Base44 כששדה חדש עוד לא פורסם.
  const dropped = new Map();
  const strip = (name, data) => {
    const out = clone(data || {});
    for (const f of dropped.get(name) || []) delete out[f];
    return out;
  };
  const maybeFail = (name, method) => {
    const err = failures.get(`${name}.${method}`);
    if (err) throw err;
  };
  const nextId = (name) => `${name.toLowerCase()}_${++seq}`;
  const stamp = () => new Date((clock += 1000)).toISOString();

  const entity = (name) => ({
    async get(id) {
      const row = table(name).get(id);
      if (!row) throw Object.assign(new Error(`${name} ${id} not found`), { status: 404 });
      return clone(row);
    },
    async filter(query = {}, sortOrOpts, limit) {
      maybeFail(name, "filter");
      // filterPage: רק הצורה filter(query, { sort, limit }) נכשלת (לבדיקת נפילה לצורה הפשוטה).
      if (sortOrOpts && typeof sortOrOpts === "object") maybeFail(name, "filterPage");
      const { sort, limit: max } = optsOf(sortOrOpts, limit);
      const rows = sortRows([...table(name).values()].filter((r) => matches(r, query)), sort);
      return clone(max ? rows.slice(0, max) : rows);
    },
    // ספירה לפי שדה — כמו aggregate של Base44 ({ rows: [{ [groupBy]: value, count }] }).
    async aggregate({ query = {}, groupBy } = {}) {
      maybeFail(name, "aggregate");
      const counts = new Map();
      for (const r of table(name).values()) if (matches(r, query)) counts.set(r[groupBy], (counts.get(r[groupBy]) || 0) + 1);
      return { rows: [...counts].map(([value, count]) => ({ [groupBy]: value, count })) };
    },
    async list(sortOrOpts, limit) {
      return this.filter({}, sortOrOpts, limit);
    },
    async create(data) {
      maybeFail(name, "create");
      const now = stamp();
      const row = { ...strip(name, data), id: data?.id || nextId(name), created_date: now, updated_date: now };
      table(name).set(row.id, row);
      return clone(row);
    },
    async update(id, data) {
      maybeFail(name, "update");
      const row = table(name).get(id);
      if (!row) throw Object.assign(new Error(`${name} ${id} not found`), { status: 404 });
      Object.assign(row, strip(name, data), { updated_date: stamp() });
      return clone(row);
    },
    async delete(id) {
      table(name).delete(id);
      return { success: true };
    },
    async deleteMany(query) {
      for (const row of [...table(name).values()]) if (matches(row, query)) table(name).delete(row.id);
      return { success: true };
    },
  });

  const entities = new Proxy({}, { get: (_, name) => (typeof name === "string" ? entity(name) : undefined) });
  const service = { entities };

  // רשומות התחלתיות נכתבות ישירות (בלי כללי האכיפה) — מצב מוכן לבדיקה.
  for (const [name, rows] of Object.entries(seed)) {
    for (const row of rows) {
      const id = row.id || nextId(name);
      table(name).set(id, { created_date: stamp(), ...clone(row), id });
    }
  }

  return {
    service,
    // context כפי שפונקציית שרת מקבלת אותו: getBase44() → { asServiceRole }.
    contextFor: (user) => ({ user, getBase44: () => ({ asServiceRole: service, entities }) }),
    // כל קריאה לפעולה הזו על הישות תיכשל, עד failOn(entity, method, null).
    failOn: (name, method, error = new Error(`${name}.${method} failed`)) =>
      error ? failures.set(`${name}.${method}`, error) : failures.delete(`${name}.${method}`),
    dropFields: (name, fields) => dropped.set(name, fields),
    rows: (name) => clone([...table(name).values()]),
    row: (name, id) => clone(table(name).get(id)),
    insert: (name, row) => {
      const id = row.id || nextId(name);
      table(name).set(id, { created_date: stamp(), ...clone(row), id });
      return id;
    },
  };
}

export const ADMIN = { id: "user_admin", role: "admin", email: "admin@example.test" };
export const STAFF = { id: "user_staff", role: "user", email: "staff@example.test" };
