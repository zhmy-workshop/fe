import { GeoBounds } from '../types/map';

export interface GeocodeResult {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  boundingBox?: [number, number, number, number];
}

export async function searchPlace(query: string): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`Geocoder error (${res.status})`);
  }

  const data = (await res.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
    boundingbox?: [string, string, string, string];
  }>;

  return data.map((item) => {
    const parts = item.display_name.split(',').map((p) => p.trim());
    return {
      displayName: item.display_name,
      shortName: parts.slice(0, 2).join(', '),
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      boundingBox: item.boundingbox
        ? [
            parseFloat(item.boundingbox[0]),
            parseFloat(item.boundingbox[1]),
            parseFloat(item.boundingbox[2]),
            parseFloat(item.boundingbox[3]),
          ]
        : undefined,
    };
  });
}

export function computeBoundsDimensionsKm(bounds: GeoBounds): {
  widthKm: number;
  heightKm: number;
  centerLat: number;
  centerLng: number;
} {
  const centerLat = (bounds.north + bounds.south) / 2;
  const centerLng = (bounds.east + bounds.west) / 2;
  const latDegKm = 111.32;
  const lngDegKm = 111.32 * Math.cos((centerLat * Math.PI) / 180);

  return {
    widthKm: Math.max(0.01, Math.abs(bounds.east - bounds.west) * lngDegKm),
    heightKm: Math.max(0.01, Math.abs(bounds.north - bounds.south) * latDegKm),
    centerLat,
    centerLng,
  };
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir} · ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}
