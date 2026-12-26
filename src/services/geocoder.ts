import { GeoBounds } from '../types/map';
import { searchPlacesApi, type SearchPlaceDto } from './api';

export type GeocodeResult = SearchPlaceDto;

/**
 * Proxies place search through `be` (/api/v1/maps/search) for user privacy
 * and Nominatim rate-limit compliance (SIG-030).
 */
export async function searchPlace(query: string): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return searchPlacesApi(trimmed);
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
