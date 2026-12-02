import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	// If Supabase sends an email link to the Site URL root (e.g. the redirect URL
	// was not on its allow list), pass the code along instead of dropping it.
	const code = url.searchParams.get('code');
	const tokenHash = url.searchParams.get('token_hash');
	if (code || tokenHash) {
		const params = new URLSearchParams(url.searchParams);
		if (!params.has('next')) params.set('next', '/auth/reset');
		redirect(303, `/auth/callback?${params}`);
	}
	redirect(303, locals.user ? '/dashboard' : '/login');
};