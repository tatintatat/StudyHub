import type { PageServerLoad } from './$types';
import type { Note } from '$lib/types';
import { NOTE_CARD_SELECT } from '$lib/server/queries';

export const load: PageServerLoad = async ({ locals, url }) => {
	const filter = url.searchParams.get('show');
	const show = filter === 'private' || filter === 'shared' ? filter : 'all';

	const { data, error } = await locals.supabase
		.from('notes')
		.select(NOTE_CARD_SELECT)
		.eq('author_id', locals.user!.id)
		.order('updated_at', { ascending: false })
		.limit(200);

	const all = (data ?? []) as unknown as Note[];
	const privateCount = all.filter((n) => n.visibility === 'private').length;
	const notes = all.filter((n) =>
		show === 'private' ? n.visibility === 'private' : show === 'shared' ? n.visibility !== 'private' : true
	);

	return {
		notes,
		show,
		counts: { all: all.length, private: privateCount, shared: all.length - privateCount },
		changed: url.searchParams.get('changed'),
		error: error ? 'Could not load your notes. Try again.' : null
	};
};
