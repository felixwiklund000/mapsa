// Enkla skydd för API-rutterna.
//
// sameOrigin: anropet kommer från vår egen sida (webbläsaren skickar
// Sec-Fetch-Site / Origin). Stoppar att andra sajter eller skript använder
// rutterna. rateLimit: högst `max` anrop per `windowMs` och besökare. Räknas i
// minnet per serverinstans – ett skydd mot missbruk, inte en exakt kvot.

export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

const buckets = new Map<string, { count: number; until: number }>();

export function rateLimit(request: Request, name: string, max: number, windowMs: number): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "okänd";
  const key = `${name}:${ip}`;
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.until < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.until < now) {
    buckets.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}
