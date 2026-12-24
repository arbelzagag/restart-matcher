// גישה למסד עבור האכיפה — תמיד דרך לקוח service role (מקבל אותו מהקורא).
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function makeDb(service) {
  const E = (name) => service.entities[name];
  const cache = new Map();

  const db = {
    async find(entity, query, limit = 50, sort) {
      if (entity === "User") return rowsOf(await E("User").filter(query));
      return rowsOf(await E(entity).filter(query, sort ? { limit, sort } : { limit }));
    },
    async get(entity, id) {
      if (!id) return null;
      const key = `${entity}:${id}`;
      if (!cache.has(key)) cache.set(key, db.find(entity, { id }, 1).then((rows) => rows[0] || null));
      return cache.get(key);
    },
    create: (entity, data) => E(entity).create(data),
    update: (entity, id, data) => E(entity).update(id, data),
    remove: (entity, id) => E(entity).delete(id),
    removeMany: (entity, query) => E(entity).deleteMany(query),
  };
  return db;
}