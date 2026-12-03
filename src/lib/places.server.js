// חיפוש כתובות בישראל דרך Photon (OpenStreetMap) — שירות חינמי, ללא מפתח.
const PHOTON = "https://photon.komoot.io/api/";
const ISRAEL_BBOX = "34.2,29.4,35.95,33.4";

function toSuggestion(f) {
  const p = f.properties || {};
  const [lng, lat] = f.geometry?.coordinates || [];
  const streetLine = [p.street, p.housenumber].filter(Boolean).join(" ");
  const place = p.city || p.locality || p.district || "";
  const main = p.name || streetLine || place;
  const secondary = [p.name && streetLine, place !== main && place].filter(Boolean).join(", ");
  return {
    placeId: `${p.osm_type || ""}${p.osm_id || ""}`,
    text: [main, secondary].filter(Boolean).join(", "),
    main,
    secondary,
    lat,
    lng,
  };
}

export async function autocompleteAddress(input) {
  const params = new URLSearchParams({ q: input, limit: "8", bbox: ISRAEL_BBOX });
  // בלי lang — השמות חוזרים כפי שהם במפה, כלומר בעברית.
  const res = await fetch(`${PHOTON}?${params}`, { headers: { "Accept-Language": "he", "User-Agent": "RESTART-Matcher/1.0" } });
  if (!res.ok) return { ok: false, suggestions: [] };
  const json = await res.json();
  const seen = new Set();
  const suggestions = (json.features || [])
    .filter((f) => f.properties?.countrycode === "IL" && f.geometry?.coordinates)
    .map(toSuggestion)
    .filter((s) => s.main && !seen.has(s.text) && seen.add(s.text));
  return { ok: true, suggestions };
}

// "W123;32.07;34.77" → { placeId, lat, lng } — רק אם הקואורדינטות בתוך ישראל.
export function parsePickedPlace(raw) {
  const [placeId, lat, lng] = String(raw || "").split(";");
  const la = Number(lat), ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln) || la < 29.4 || la > 33.4 || ln < 34.2 || ln > 35.95) return null;
  return { placeId: `osm:${placeId.slice(0, 40)}`, lat: la, lng: ln };
}