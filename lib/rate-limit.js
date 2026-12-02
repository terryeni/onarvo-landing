export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 5, now = () => Date.now() } = {}) {
  const hits = new Map();

  function prune(ts) {
    for (const [ip, times] of hits) {
      const next = times.filter((t) => ts - t < windowMs);
      if (next.length) hits.set(ip, next);
      else hits.delete(ip);
    }
  }

  return {
    check(ip) {
      const ts = now();
      prune(ts);
      const times = hits.get(ip) || [];
      if (times.length >= max) {
        const retryMs = windowMs - (ts - times[0]);
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) };
      }
      times.push(ts);
      hits.set(ip, times);
      return { ok: true, remaining: max - times.length };
    },
    reset() {
      hits.clear();
    },
  };
}

export function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}
