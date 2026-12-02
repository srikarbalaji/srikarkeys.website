/**
 * Throttle for invitation acceptance.
 *
 * Same shape as the enquiry and login limits: in-process, reset on restart,
 * not shared between instances. It exists to stop scripted guessing at tokens
 * and password spraying, not as a durable quota.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_TRACKED = 5000;

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function checkAcceptanceRate(
  key: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  if (buckets.size > MAX_TRACKED) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
