import { MapPin, Navigation } from "lucide-react";
import { googleMapsUrl, wazeUrl } from "@/lib/map-links";

// פתיחת הכתובת ב-Google Maps או ב-Waze.
export default function LocationLinks({ address, placeId, lat, lng }) {
  if (!address && lat == null) return null;
  const loc = { address, placeId, lat, lng };
  const cls = "inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[13px] font-semibold text-primary transition-colors hover:bg-accent";
  return (
    <div className="flex flex-wrap gap-2">
      <a href={googleMapsUrl(loc)} target="_blank" rel="noopener noreferrer" className={cls}>
        <MapPin className="h-3.5 w-3.5" /> Google Maps
      </a>
      <a href={wazeUrl(loc)} target="_blank" rel="noopener noreferrer" className={cls}>
        <Navigation className="h-3.5 w-3.5" /> Waze
      </a>
    </div>
  );
}