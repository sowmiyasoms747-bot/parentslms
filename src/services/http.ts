/* Thin fetch wrapper. Swap BASE_URL and auth for the real API; module services keep their signatures. */
import { useSession } from '@/store/session';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public data: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

function base(): string {
  return typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'http://localhost';
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  opts: { shell?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = useSession.getState().token;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (
    !opts.shell &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mockError') === '1'
  ) {
    headers['x-mock-error'] = '1';
  }
  const res = await fetch(`${base()}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError(
      res.status,
      String(data.code ?? 'ERROR'),
      String(data.message ?? 'Something went wrong.'),
      data,
    );
  }
  return data as T;
}

export const api = {
  /** shell: calls made by the app shell; ?mockError=1 does not break them. */
  get: <T>(path: string, opts?: { shell?: boolean }) => request<T>('GET', path, undefined, opts),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
};
