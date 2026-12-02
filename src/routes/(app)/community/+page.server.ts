import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { StudyCard, StudySubject } from '$lib/types';
import { formText as clean, isUuid } from '$lib/server/guards';

export type FolderWithCards = StudySubject & { flashcards: StudyCard[] };

export const load: PageServerLoad = async ({ locals }) => {
	const me = locals.user!.id;
	const [folders, people] = await Promise.all([
		locals.supabase
			.from('study_subjects')
			.select('*, flashcards(*)')
			.eq('owner_id', me)
			.order('created_at', { ascending: true })
			.order('created_at', { referencedTable: 'flashcards', ascending: true }),
		locals.supabase.from('profiles').select('id, full_name, avatar_color, role').neq('id', me).order('full_name').limit(300)
	]);
	return {
		folders: (folders.data ?? []) as FolderWithCards[],
		people: (people.data ?? []) as { id: string; full_name: string; avatar_color: string | null; role: string }[]
	};
};

const COLORS = ['#BFE0FF', '#BDEBCB', '#CFE0FF', '#D6DDFF', '#BFE9FF', '#FF9C88'];

export const actions: Actions = {
	createSubject: async ({ request, locals }) => {
		const name = clean((await request.formData()).get('name'));
		if (!name) return fail(400, { error: 'Give the subject a name.', action: 'createSubject' });
		if (name.length > 80) return fail(400, { error: 'Subject names can be up to 80 characters.', action: 'createSubject' });
		const { count } = await locals.supabase.from('study_subjects').select('id', { count: 'exact', head: true }).eq('owner_id', locals.user!.id);
		const { error } = await locals.supabase
			.from('study_subjects')
			.insert({ owner_id: locals.user!.id, name, color: COLORS[(count ?? 0) % COLORS.length] });
		if (error) {
			const dup = error.code === '23505';
			return fail(dup ? 409 : 500, { error: dup ? 'You already have a subject with that name.' : 'Could not create the subject.', action: 'createSubject' });
		}
		return { ok: true, action: 'createSubject' };
	},

	renameSubject: async ({ request, locals }) => {
		const form = await request.formData();
		const id = clean(form.get('id'));
		const name = clean(form.get('name'));
		if (!isUuid(id) || !name) return fail(400, { error: 'A subject needs a name.', action: 'renameSubject' });
		if (name.length > 80) return fail(400, { error: 'Subject names can be up to 80 characters.', action: 'renameSubject' });
		const { error } = await locals.supabase.from('study_subjects').update({ name }).eq('id', id).eq('owner_id', locals.user!.id);
		if (error) return fail(error.code === '23505' ? 409 : 500, { error: error.code === '23505' ? 'You already have a subject with that name.' : 'Could not rename the subject.', action: 'renameSubject' });
		return { ok: true, action: 'renameSubject' };
	},

	deleteSubject: async ({ request, locals }) => {
		const id = clean((await request.formData()).get('id'));
		if (!isUuid(id)) return fail(400, { error: 'Missing subject.', action: 'deleteSubject' });
		const { error } = await locals.supabase.from('study_subjects').delete().eq('id', id).eq('owner_id', locals.user!.id);
		if (error) return fail(500, { error: 'Could not delete the subject.', action: 'deleteSubject' });
		return { ok: true, action: 'deleteSubject' };
	},

	addCard: async ({ request, locals }) => {
		const form = await request.formData();
		const subjectId = clean(form.get('subject_id'));
		const front = clean(form.get('front'));
		const back = clean(form.get('back'));
		// A subject is mandatory — the database enforces it too (NOT NULL + owner trigger).
		if (!isUuid(subjectId)) return fail(400, { error: 'Choose or create a subject first.', action: 'addCard' });
		if (!front || !back) return fail(400, { error: 'Fill in both the question and the answer.', action: 'addCard' });
		if (front.length > 600) return fail(400, { error: 'Questions can be up to 600 characters.', action: 'addCard' });
		if (back.length > 1200) return fail(400, { error: 'Answers can be up to 1,200 characters.', action: 'addCard' });
		const { error } = await locals.supabase.from('flashcards').insert({ subject_id: subjectId, owner_id: locals.user!.id, front, back });
		if (error) return fail(500, { error: 'Could not add the flashcard to that subject.', action: 'addCard' });
		return { ok: true, action: 'addCard', subjectId };
	},

	deleteCard: async ({ request, locals }) => {
		const id = clean((await request.formData()).get('id'));
		if (!isUuid(id)) return fail(400, { error: 'Missing flashcard.', action: 'deleteCard' });
		const { error } = await locals.supabase.from('flashcards').delete().eq('id', id).eq('owner_id', locals.user!.id);
		if (error) return fail(500, { error: 'Could not delete the flashcard.', action: 'deleteCard' });
		return { ok: true, action: 'deleteCard' };
	},

	toggleMastered: async ({ request, locals }) => {
		const form = await request.formData();
		const id = clean(form.get('id'));
		const mastered = clean(form.get('mastered')) === 'true';
		if (!isUuid(id)) return fail(400, { error: 'Missing flashcard.', action: 'toggleMastered' });
		const { error } = await locals.supabase.from('flashcards').update({ mastered }).eq('id', id).eq('owner_id', locals.user!.id);
		if (error) return fail(500, { error: 'Could not update the flashcard.', action: 'toggleMastered' });
		return { ok: true, action: 'toggleMastered' };
	}
};
