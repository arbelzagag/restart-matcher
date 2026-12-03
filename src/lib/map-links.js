// קישורי ניווט לכתובת — עם קואורדינטות כשיש, אחרת לפי הטקסט.
export function googleMapsUrl({ address, placeId, lat, lng }) {
  const query = lat != null && lng != null ? `${lat},${lng}` : address;
  const params = new URLSearchParams({ api: "1", query: query || "" });
  if (placeId) params.set("query_place_id", placeId);
  return `https://www.google.com/maps/search/?${params}`;
}

export function wazeUrl({ address, lat, lng }) {
  const params = new URLSearchParams(lat != null && lng != null ? { ll: `${lat},${lng}`, navigate: "yes" } : { q: address || "", navigate: "yes" });
  return `https://waze.com/ul?${params}`;
}