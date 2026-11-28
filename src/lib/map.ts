import { readEnv } from "@/lib/env";

type MapInfo = { addressLine: string; city: string; region: string; mapsUrl: string };

const ALLOWED_HOSTS = ["www.google.com", "google.com", "maps.google.com"];

function safeEmbed(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || !ALLOWED_HOSTS.includes(u.hostname) || !u.pathname.startsWith("/maps")) return "";
    return u.toString();
  } catch {
    return "";
  }
}

// Where the embedded map points. In order of preference:
// 1. MAP_EMBED_URL: the src of the iframe from Google Maps, Share, Embed a map. Gives an exact pin.
// 2. The map link saved in admin Settings, if it is already an embed link.
// 3. A map search for the studio address saved in admin Settings (or the fallback address in config/salon.ts).
//    This is only as exact as that address, so `approximate` is true.
export function resolveMap(info: MapInfo) {
  const address = [info.addressLine, info.city, info.region].filter(Boolean).join(", ");
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  const direct = safeEmbed(readEnv("MAP_EMBED_URL")?.trim() ?? "");
  if (direct) return { embedSrc: direct, mapsUrl: info.mapsUrl, directionsUrl, address, approximate: false };
  if (info.mapsUrl.includes("/maps/embed")) {
    const fromSettings = safeEmbed(info.mapsUrl);
    if (fromSettings) return { embedSrc: fromSettings, mapsUrl: info.mapsUrl, directionsUrl, address, approximate: false };
  }
  if (!address) return { embedSrc: "", mapsUrl: info.mapsUrl, directionsUrl, address, approximate: true };
  return {
    embedSrc: `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`,
    mapsUrl: info.mapsUrl,
    directionsUrl,
    address,
    approximate: true,
  };
}
