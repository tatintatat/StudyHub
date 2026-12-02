import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isLspuStudentEmail, normalizeLspuEmail, safeNext } from '$lib/utils';
import { allow } from '$lib/server/guards';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) {
		redirect(303, safeNext(url.searchParams.get('redirect')));
	}
	return {
		next: safeNext(url.searchParams.get('redirect')),
		setupRequired: locals.setupRequired,
		authError: url.searchParams.get('error')
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { request, locals, url } = event;
		const form = await request.formData();
		const email = normalizeLspuEmail(String(form.get('email') ?? ''));
		const password = String(form.get('password') ?? '');
		const next = safeNext(String(form.get('next') ?? url.searchParams.get('redirect') ?? ''));

		if (!isLspuStudentEmail(email)) {
			return fail(400, { error: 'Use your LSPU student email, for example 0000-0000@lspu.edu.ph.', email, next });
		}
		if (!password) {
			return fail(400, { error: 'Enter your password.', email, next });
		}
		// 8 attempts per 5 minutes for one address from one network, 40 per network overall.
		if (!allow(event, 'login', 8, 5 * 60_000, email) || !allow(event, 'login-ip', 40, 5 * 60_000)) {
			return fail(429, { error: 'Too many sign-in attempts. Wait a few minutes, then try again.', email, next });
		}

		const { error } = await locals.supabase.auth.signInWithPassword({ email, password });

		if (error) {
			const message =
				error.message.toLowerCase().includes('invalid login')
					? 'That email and password do not match. Check both and try again.'
					: error.message.toLowerCase().includes('email not confirmed')
						? 'Your email is not confirmed yet. Check your inbox for the confirmation link.'
						: error.message;
			return fail(400, { error: message, email, next });
		}

		redirect(303, next);
	}
};
