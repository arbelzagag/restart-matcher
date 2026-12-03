// חיפוש כתובות ב-Google Maps (Places API New) — דרך המחבר המנוהל, בעברית ובישראל.
const callPlaces = (service, req) => service.connectors.callApi("google_maps", { host: "places", ...req });

export async function autocompleteAddress(service, input, sessionToken) {
  const res = await callPlaces(service, {
    method: "POST",
    path: "/v1/places:autocomplete",
    query: { fields: "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat" },
    body: { input, sessionToken, languageCode: "he", regionCode: "il", includedRegionCodes: ["il"] },
  });
  if (!res?.success) return { ok: false, suggestions: [] };
  const suggestions = (res.data?.suggestions || [])
    .map((s) => s.placePrediction)
    .filter(Boolean)
    .map((p) => ({
      placeId: p.placeId,
      text: p.text?.text || "",
      main: p.structuredFormat?.mainText?.text || p.text?.text || "",
      secondary: p.structuredFormat?.secondaryText?.text || "",
    }));
  return { ok: true, suggestions };
}

// פרטי המקום שנבחר — כתובת מלאה וקואורדינטות. null אם נכשל.
export async function placeDetails(service, placeId, sessionToken) {
  const res = await callPlaces(service, {
    method: "GET",
    path: `/v1/places/${encodeURIComponent(placeId)}`,
    query: { fields: "id,formattedAddress,location", languageCode: "he", regionCode: "il", ...(sessionToken ? { sessionToken } : {}) },
  });
  if (!res?.success || !res.data?.location) return null;
  return {
    placeId: res.data.id || placeId,
    address: res.data.formattedAddress || "",
    lat: res.data.location.latitude,
    lng: res.data.location.longitude,
  };
}