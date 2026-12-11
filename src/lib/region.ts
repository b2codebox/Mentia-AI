// Which country's numbers and contacts to show.
//
// A region picked in Settings wins. On "Automatic" the country comes from the
// person's IP address, looked up once per tab; until that answers, or if it
// fails, the browser's time zone and language stand in.
//
// The lookup shows the IP address to a third party, so: only the region is kept,
// no cookie or referrer goes with the request, and picking a region by hand means
// it is never made. A hosted product should do this on its own server.

export type Region = 'RO' | 'DE' | 'OTHER';
export type RegionSetting = 'auto' | Region;

export const REGION_LABELS: Record<Region, string> = { RO: 'Romania', DE: 'Germany', OTHER: 'Another country' };

export const LOOKUP_URL = 'https://api.country.is/';

export function regionFromCountry(code: string): Region {
  return code === 'RO' || code === 'DE' ? code : 'OTHER';
}

export function guessRegion(timeZone: string, language: string): Region {
  if (timeZone === 'Europe/Bucharest') return 'RO';
  if (timeZone === 'Europe/Berlin') return 'DE';
  if (/^ro(-|$)/i.test(language)) return 'RO';
  if (/^de(-DE)?$/i.test(language)) return 'DE';
  return 'OTHER';
}

export function browserRegion(): Region {
  try {
    return guessRegion(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language);
  } catch {
    return 'OTHER';
  }
}

/** The region for this connection's IP address, or null if it cannot be found. */
export async function lookupRegion(fetcher: typeof fetch = fetch): Promise<Region | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetcher(LOOKUP_URL, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) return null;
    const { country } = (await res.json()) as { country?: unknown };
    return typeof country === 'string' && /^[A-Z]{2}$/.test(country) ? regionFromCountry(country) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const resolveRegion = (setting: RegionSetting, detected: Region): Region =>
  setting === 'auto' ? detected : setting;
