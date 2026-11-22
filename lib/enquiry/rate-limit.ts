/**
 * Lightweight in-process rate limiting for the public enquiry endpoint.
 *
 * This is intentionally the same shape as the login throttle in lib/auth.ts:
 * no dependency, no shared store. It resets when the server process restarts
 * and is not shared between instances, so it is a speed bump for automated
 * abuse rather than a hard guarantee. If the site ever runs on more than one
 * instance, replace the Map with a shared store.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS = 5;
const MAX_TRACKED_CLIENTS = 5000;

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function prune(now: number): void {
  if (buckets.size <= MAX_TRACKED_CLIENTS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Counts one submission for `key`. Invalid submissions still consume quota, so
 * repeatedly probing the endpoint is throttled the same way.
 */
export function checkEnquiryRate(key: string, now = Date.now()): RateResult {
  prune(now);

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= MAX_SUBMISSIONS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Test helper: clears every bucket so suites do not leak state. */
export function resetEnquiryRateLimits(): void {
  buckets.clear();
}
