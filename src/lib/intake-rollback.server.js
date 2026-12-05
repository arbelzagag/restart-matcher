// מעקב אחר הרשומות שנוצרו בשליחת טופס, ומחיקתן אם הפנייה נכשלה — כדי שלא יישארו לקוחות או פניות חלקיות.
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function createRollback(service) {
  const created = [];

  const track = (entity, res) => {
    if (res?.ok && res.record?.id) created.push({ entity, id: res.record.id });
    return res;
  };

  // לקוח חדש נמחק רק אם לא נשארו לו פניות; איתו נמחקים השיוכים ואיש הקשר שנוצר עבורו אוטומטית.
  async function removeAccount(id) {
    const opps = rowsOf(await service.entities.Opportunity.filter({ account_id: id }, { limit: 1 }));
    if (opps.length) return;
    const account = await service.entities.Account.get(id).catch(() => null);
    const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: id }, { limit: 50 }));
    for (const l of links) await service.entities.ContactAccount.delete(l.id).catch(() => null);
    const auto = account?.customer_type === "individual" ? account.primary_contact_id : null;
    if (auto && !created.some((c) => c.id === auto)) {
      const other = rowsOf(await service.entities.ContactAccount.filter({ contact_id: auto }, { limit: 1 }));
      if (!other.length) await service.entities.Contact.delete(auto).catch(() => null);
    }
    await service.entities.Account.delete(id).catch(() => null);
  }

  // מחיקה בסדר הפוך ליצירה: קודם הרשומות הנלוות והפנייה, בסוף איש הקשר והלקוח.
  async function rollback() {
    for (const { entity, id } of [...created].reverse()) {
      if (entity === "Account") await removeAccount(id).catch(() => null);
      else await service.entities[entity].delete(id).catch(() => null);
    }
    created.length = 0;
  }

  return { track, rollback };
}