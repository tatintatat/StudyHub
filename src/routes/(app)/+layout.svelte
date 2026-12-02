<script lang="ts">
	import AppNavbar from '$lib/components/AppNavbar.svelte';
	import MessageToastHost from '$lib/components/MessageToastHost.svelte';
	import { realtime } from '$lib/stores/realtime.svelte';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import type { Activity, Department, Profile } from '$lib/types';

	let {
		data,
		children
	}: {
		data: {
			profile: Profile;
			departments: Department[];
			counts: { saved: number; contributions: number; attempts: number; moderation: number };
			recentActivity: Activity[];
			notifications: Activity[];
			unreadNotifications: number;
			unreadMessages: number;
		};
		children: import('svelte').Snippet;
	} = $props();

	// One realtime hub for the whole app: presence + incoming messages.
	// Only the signed-in user's id may restart it. Reading `unreadMessages` here
	// used to tear the channels down and reconnect on every navigation, which made
	// everyone flicker offline and could drop messages in between.
	$effect(() => {
		const id = data.profile.id;
		untrack(() => realtime.start(id, data.unreadMessages));
		return () => realtime.stop();
	});

	// Each section gets its own paper colour (see :root[data-section] in app.css).
	$effect(() => {
		const section = page.url.pathname.split('/')[1] || 'dashboard';
		document.documentElement.dataset.section = section;
	});
	$effect(() => () => {
		delete document.documentElement.dataset.section;
	});
</script>

<a
	href="#main"
	class="sr-only z-[200] rounded-lg border-2 border-ink bg-volt px-4 py-2 text-sm font-bold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
>
	Skip to content
</a>

<div class="flex min-h-dvh flex-col">
	<AppNavbar
		profile={data.profile}
		counts={data.counts}
		activity={data.recentActivity}
		notifications={data.notifications}
		unread={data.unreadNotifications}
	/>

	<main id="main" class="unfold-stack page-container flex-1 pb-14 pt-6 md:pt-8">
		{@render children()}
	</main>

	<footer class="page-container pb-8">
		<p class="max-w-[720px] text-[0.8125rem] leading-relaxed text-ink-soft">
			StudyHub is an independent community platform. Courses, lessons and notes are submitted by students and
			are not official university curriculum.
		</p>
	</footer>
</div>

<MessageToastHost />
