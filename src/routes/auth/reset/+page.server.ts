import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		redirect(303, `/login?error=${encodeURIComponent('Reset page opened but no session was created (reset). Request a new email and open it in the same browser.')}`);
	}
	return { email: locals.user.email ?? '' };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		const confirm = String(form.get('confirm') ?? '');

		if (password.length < 8 || password.length > 128) {
			return fail(400, { error: 'Use 8 to 128 characters for your password.' });
		}
		if (password !== confirm) {
			return fail(400, { error: 'The two passwords do not match.' });
		}

		const { error } = await locals.supabase.auth.updateUser({ password });

		if (error) {
			return fail(400, { error: error.message });
		}

		redirect(303, '/dashboard?notice=password-updated');
	}
};