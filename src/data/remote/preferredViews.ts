import { type ParsedPreferredViews, parsePreferredViews } from '@/domain/preferredViews';

/** config/preferred-views.json, served by the API (server/app.mjs). In development Vite proxies /api. */
export const PREFERRED_VIEWS_URL = `${import.meta.env.BASE_URL}api/preferred-views`;
const TIMEOUT_MS = 15_000;

export class PreferredViewsError extends Error {
  override name = 'PreferredViewsError';
}

/** Loads the preferred-apartments views. Throws PreferredViewsError when the file is unavailable. */
export async function fetchPreferredViews({
  fetchImpl = fetch,
  timeoutMs = TIMEOUT_MS,
}: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}): Promise<ParsedPreferredViews> {
  const url = PREFERRED_VIEWS_URL;
  let res: Response;
  try {
    res = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new PreferredViewsError(
      `No response from ${url}: ${e instanceof Error ? e.message : ''}`,
    );
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new PreferredViewsError(`${url} did not return JSON`);
  }
  if (!res.ok) {
    const detail =
      body && typeof body === 'object' && 'error' in body ? `: ${String(body.error)}` : '';
    throw new PreferredViewsError(`${url} answered ${res.status}${detail}`);
  }
  return parsePreferredViews(body);
}
