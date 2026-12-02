import type { RequestEvent } from '@sveltejs/kit';
import { checkRateLimit } from './rate-limit';

/** Any RFC-4122 style UUID (what Supabase / Postgres generate). */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

/** Trimmed string from a FormData entry ('' when missing or a File). */
export const formText = (value: FormDataEntryValue | null): string =>
	typeof value === 'string' ? value.trim() : '';

/**
 * Best-effort client identifier for rate limiting anonymous endpoints
 * (login, register, password reset). Falls back to "unknown" so the limiter
 * still protects the endpoint when the adapter cannot report an address.
 */
export function clientKey(event: Pick<RequestEvent, 'getClientAddress'>): string {
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}

/** True when the caller is still inside the allowance for `bucket`. */
export function allow(
	event: Pick<RequestEvent, 'getClientAddress'>,
	bucket: string,
	max: number,
	windowMs: number,
	extra = ''
): boolean {
	return checkRateLimit(`${bucket}:${clientKey(event)}${extra ? `:${extra}` : ''}`, max, windowMs);
}

/** Upper bound for JSON blobs we store verbatim (quiz / exam answers). */
export const MAX_ANSWER_BYTES = 64_000;

/**
 * Keeps only plain string/number answers with sane lengths so a client can't
 * stash an arbitrary document in `quiz_attempts.answers`.
 */
export function cleanAnswers(input: unknown): Record<string, number | string> | null {
	if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
	const out: Record<string, number | string> = {};
	for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
		if (key.length > 64) return null;
		if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
		else if (typeof value === 'string') out[key] = value.slice(0, 2000);
		else if (value === null || value === undefined) continue;
		else return null;
	}
	return JSON.stringify(out).length <= MAX_ANSWER_BYTES ? out : null;
}
