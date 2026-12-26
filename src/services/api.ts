import { AuthUser, MapPreviewRequest, Tier1PreviewResponse } from '../types/map';

const API_BASE = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data && typeof data.error === 'string') return data.error;
  } catch {
    // Non-JSON error body
  }
  return `Request failed (${res.status})`;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (res.status === 401) return null;
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  const data = (await res.json()) as { user: AuthUser };
  return data.user;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  const data = (await res.json()) as { user: AuthUser };
  return data.user;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  const data = (await res.json()) as { user: AuthUser };
  return data.user;
}

export async function logoutUser(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok && res.status !== 204 && res.status !== 401) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
}

export async function fetchTier1Preview(
  payload: MapPreviewRequest,
  signal?: AbortSignal
): Promise<Tier1PreviewResponse> {
  const res = await fetch(`${API_BASE}/api/v1/maps/preview`, {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  return (await res.json()) as Tier1PreviewResponse;
}

export interface SearchPlaceDto {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  boundingBox?: [number, number, number, number];
}

export async function searchPlacesApi(query: string): Promise<SearchPlaceDto[]> {
  const res = await fetch(
    `${API_BASE}/api/v1/maps/search?q=${encodeURIComponent(query)}`,
    {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    }
  );
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  const data = (await res.json()) as { results: SearchPlaceDto[] };
  return data.results ?? [];
}
