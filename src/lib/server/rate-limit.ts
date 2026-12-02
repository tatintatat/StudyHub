// In-memory fixed-window rate limiter for API endpoints and auth forms.
// (Per server instance. Fine for a single node / small deployment; use a shared
// store such as Redis or Upstash if you scale out to many instances.)
const store = new Map<string, { count: number; resetAt: number }>();

/** Hard ceiling so a flood of unique keys can never exhaust memory. */
const MAX_BUCKETS = 10_000;

function sweep(now: number) {
	for (const [key, entry] of store) {
		if (now > entry.resetAt) store.delete(key);
	}
}

// Clean up expired buckets periodically (every 5 minutes)
if (typeof setInterval !== 'undefined') {
	const timer = setInterval(() => sweep(Date.now()), 5 * 60 * 1000);
	(timer as unknown as { unref?: () => void }).unref?.();
}

/**
 * Checks whether a given key exceeds the maximum requests allowed within windowMs.
 * Returns true if allowed, false if rate limited.
 */
export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
	const now = Date.now();
	const entry = store.get(key);

	if (!entry || now > entry.resetAt) {
		if (store.size >= MAX_BUCKETS) {
			sweep(now);
			// Still full of live buckets: drop the oldest instead of growing.
			if (store.size >= MAX_BUCKETS) {
				const oldest = store.keys().next().value;
				if (oldest !== undefined) store.delete(oldest);
			}
		}
		store.set(key, { count: 1, resetAt: now + windowMs });
		return true;
	}

	if (entry.count >= maxRequests) {
		return false;
	}

	entry.count += 1;
	return true;
}

/** Seconds until the bucket resets (0 when it is not limited). */
export function retryAfterSeconds(key: string): number {
	const entry = store.get(key);
	if (!entry) return 0;
	return Math.max(0, Math.ceil((entry.resetAt - Date.now()) / 1000));
}
