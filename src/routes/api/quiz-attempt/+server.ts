import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { answersMatch } from '$lib/utils';
import { cleanAnswers, UUID } from '$lib/server/guards';
import { checkRateLimit } from '$lib/server/rate-limit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Sign in to save quiz results.' }, { status: 401 });
	if (!checkRateLimit(`quiz:${locals.user.id}`, 40, 60_000)) {
		return json({ error: 'Too many submissions. Wait a moment and try again.' }, { status: 429 });
	}

	let body: { generationId?: string; answers?: Record<string, number | string> };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid request body.' }, { status: 400 });
	}

	const generationId = body.generationId ?? '';
	if (!UUID.test(generationId)) return json({ error: 'Unknown quiz.' }, { status: 400 });
	const answers = cleanAnswers(body.answers);
	if (!answers) return json({ error: 'Answers are missing or too large.' }, { status: 400 });

	const { data: generation, error: generationError } = await locals.supabase
		.from('ai_generations')
		.select('id, kind, payload')
		.eq('id', generationId)
		.eq('user_id', locals.user.id)
		.maybeSingle();

	if (generationError || !generation) return json({ error: 'Quiz not found.' }, { status: 404 });
	if (generation.kind !== 'quiz') return json({ error: 'This generation is not a quiz.' }, { status: 400 });

	const questions = (generation.payload?.questions ?? []) as {
		id: string;
		answer: number;
		options: string[];
		explanation: string;
	}[];
	const identification = (generation.payload?.identification ?? []) as {
		id: string;
		answer: string;
		explanation: string;
	}[];

	if (!Array.isArray(questions) || questions.length === 0) {
		return json({ error: 'This quiz has no questions.' }, { status: 400 });
	}

	const allQuestionIds = [...questions, ...identification].map((question) => question.id);
	if (
		allQuestionIds.some((id) => {
			const answer = answers[id];
			return typeof answer !== 'number' && (typeof answer !== 'string' || answer.trim().length === 0);
		})
	) {
		return json({ error: 'Answer every question before checking your quiz.' }, { status: 400 });
	}

	let score = 0;
	const objectiveResults = questions.map((question) => {
		const chosen = answers[question.id];
		const correct = chosen === question.answer;
		if (correct) score += 1;
		return {
			id: question.id,
			type: 'objective' as const,
			chosen: typeof chosen === 'number' ? chosen : -1,
			answer: question.answer,
			correct,
			explanation: question.explanation,
			options: question.options
		};
	});
	const identificationResults = identification.map((question) => {
		const chosen = answers[question.id];
		const correct = typeof chosen === 'string' && answersMatch(chosen, question.answer);
		if (correct) score += 1;
		return {
			id: question.id,
			type: 'identification' as const,
			chosen: typeof chosen === 'string' ? chosen : '',
			answer: question.answer,
			correct,
			explanation: question.explanation,
			options: []
		};
	});
	const results = [...objectiveResults, ...identificationResults];

	const { error: insertError } = await locals.supabase.from('quiz_attempts').insert({
		user_id: locals.user.id,
		generation_id: generationId,
		score,
		total: results.length,
		answers
	});

	if (insertError) {
		throw error(400, 'Could not save your quiz attempt. Try again.');
	}

	return json({ score, total: results.length, results });
};
