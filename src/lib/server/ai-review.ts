import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';
import { allow } from './guards';
import {
	REVIEW_RESPONSE_SCHEMA,
	heldNote,
	SYSTEM_PROMPT,
	buildReviewInput,
	parseReview,
	type NoteForReview,
	type ReviewResult
} from './ai-review-core';

const DEFAULT_MODEL = 'gemini-2.5-flash';

/**
 * Asks Gemini whether a note is appropriate and educational.
 *
 * - No GEMINI_API_KEY set  -> { skipped: true, verdict: 'approve' }: publishing works as before.
 * - Gemini unreachable / over quota / blocked -> held for a moderator
 *   (set AI_REVIEW_ON_ERROR=publish to publish instead).
 */
export async function reviewNote(note: NoteForReview): Promise<ReviewResult> {
	const apiKey = env.GEMINI_API_KEY;
	if (!apiKey) return { verdict: 'approve', reason: '', skipped: true };

	const onError: ReviewResult =
		env.AI_REVIEW_ON_ERROR === 'publish'
			? { verdict: 'approve', reason: '', skipped: true }
			: {
					verdict: 'review',
					reason: 'The automatic check is busy right now, so a moderator will look at it.',
					skipped: true
				};

	const model = env.GEMINI_MODEL || DEFAULT_MODEL;
	try {
		const response = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
			{
				method: 'POST',
				headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
				signal: AbortSignal.timeout(8000),
				body: JSON.stringify({
					systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
					contents: [{ role: 'user', parts: [{ text: buildReviewInput(note) }] }],
					generationConfig: {
						temperature: 0,
						maxOutputTokens: 300,
						responseMimeType: 'application/json',
						responseSchema: REVIEW_RESPONSE_SCHEMA,
						...(model.includes('2.5-flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {})
					}
				})
			}
		);
		if (!response.ok) {
			console.error('[ai-review] Gemini HTTP', response.status);
			return onError;
		}
		const json = (await response.json()) as {
			promptFeedback?: { blockReason?: string };
			candidates?: { content?: { parts?: { text?: string }[] } }[];
		};
		if (json.promptFeedback?.blockReason) {
			return {
				verdict: 'review',
				reason: 'The safety filter flagged this note, so a moderator will look at it.',
				skipped: false
			};
		}
		return parseReview(json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join(''));
	} catch (error) {
		console.error('[ai-review] request failed', error instanceof Error ? error.message : error);
		return onError;
	}
}

export type PublishDecision = {
	status: 'verified' | 'submitted';
	moderatorNote: string | null;
	/** True when the note is waiting for a moderator instead of being live. */
	held: boolean;
};

/**
 * Decides what happens to a note that is about to become visible to others.
 * Private notes, and notes written by moderators/admins, skip the check.
 */
export async function decidePublish(
	event: Pick<RequestEvent, 'getClientAddress' | 'locals'>,
	note: NoteForReview,
	visibility: string
): Promise<PublishDecision> {
	const live: PublishDecision = { status: 'verified', moderatorNote: null, held: false };
	if (visibility === 'private') return live;
	const role = event.locals.profile?.role;
	if (role === 'moderator' || role === 'admin') return live;

	// Cap AI calls per student so nobody can burn the quota.
	if (!allow(event, 'ai-review', 12, 10 * 60_000, event.locals.user?.id ?? '')) {
		return {
			status: 'submitted',
			moderatorNote: heldNote('You are posting very quickly, so a moderator will look at this one.'),
			held: true
		};
	}

	const result = await reviewNote(note);
	if (result.verdict === 'approve') return live;
	return { status: 'submitted', moderatorNote: heldNote(result.reason), held: true };
}
