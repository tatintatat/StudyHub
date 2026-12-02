import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { StudySubject } from '$lib/types';
import { isUuid } from '$lib/server/guards';

export const load: PageServerLoad = async ({ locals }) => {
	const me = locals.user!.id;
	const s = locals.supabase;
	const [folders, cards, mastered, attempts, sessions, allSessions] = await Promise.all([
		s.from('study_subjects').select('*, flashcards(count)').eq('owner_id', me).order('created_at'),
		s.from('flashcards').select('id', { count: 'exact', head: true }).eq('owner_id', me),
		s.from('flashcards').select('id', { count: 'exact', head: true }).eq('owner_id', me).eq('mastered', true),
		s.from('quiz_attempts').select('id', { count: 'exact', head: true }).eq('user_id', me),
		s.from('study_sessions').select('id, minutes, created_at, subject:study_subjects(name)').eq('user_id', me).order('created_at', { ascending: false }).limit(6),
		// Every session counts toward the total, not just the ones shown in the list.
		s.from('study_sessions').select('minutes').eq('user_id', me).limit(5000)
	]);
	const rows = (sessions.data ?? []) as unknown as { id: string; minutes: number; created_at: string; subject: { name: string } | null }[];
	return {
		folders: (folders.data ?? []) as unknown as (StudySubject & { flashcards: { count: number }[] })[],
		stats: {
			subjects: folders.data?.length ?? 0,
			cards: cards.count ?? 0,
			mastered: mastered.count ?? 0,
			quizzes: attempts.count ?? 0,
			minutes: ((allSessions.data ?? []) as { minutes: number }[]).reduce((n, r) => n + r.minutes, 0)
		},
		sessions: rows
	};
};

export const actions: Actions = {
	logSession: async ({ request, locals }) => {
		const form = await request.formData();
		const minutes = Math.round(Number(form.get('minutes')));
		const rawSubject = String(form.get('subject_id') ?? '');
		if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) return fail(400, { error: 'Sessions must be between 1 and 600 minutes.' });
		if (rawSubject && !isUuid(rawSubject)) return fail(400, { error: 'Pick one of your own subjects.' });
		let subject: string | null = null;
		if (rawSubject) {
			// A session can only point at a folder the student owns.
			const { data: owned } = await locals.supabase
				.from('study_subjects')
				.select('id')
				.eq('id', rawSubject)
				.eq('owner_id', locals.user!.id)
				.maybeSingle();
			if (!owned) return fail(400, { error: 'Pick one of your own subjects.' });
			subject = owned.id as string;
		}
		const { error } = await locals.supabase.from('study_sessions').insert({ user_id: locals.user!.id, subject_id: subject, minutes });
		if (error) return fail(500, { error: 'Could not save the session.' });
		return { ok: true };
	}
};
