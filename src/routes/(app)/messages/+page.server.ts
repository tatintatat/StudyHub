import type { PageServerLoad } from './$types';
import type { Message } from '$lib/types';
import { isUuid } from '$lib/server/guards';

export const load: PageServerLoad = async ({ locals, url }) => {
	const supabase = locals.supabase;
	const me = locals.user!.id;

	const [people, recent] = await Promise.all([
		supabase.from('profiles').select('id, full_name, avatar_color, role').neq('id', me).order('full_name').limit(300),
		supabase
			.from('messages')
			.select('*')
			.or(`sender_id.eq.${me},receiver_id.eq.${me}`)
			.order('created_at', { ascending: false })
			.limit(400)
	]);

	const peopleRows = (people.data ?? []) as { id: string; full_name: string; avatar_color: string | null; role: string }[];
	const requested = url.searchParams.get('with');
	// Only ever hand the client a partner id that is a real UUID and a real person.
	const partner = isUuid(requested) && peopleRows.some((p) => p.id === requested) ? requested : null;

	return {
		people: peopleRows,
		recent: ((recent.data ?? []) as Message[]).reverse(),
		with: partner
	};
};
