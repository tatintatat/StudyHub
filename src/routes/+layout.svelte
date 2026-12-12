<script lang="ts">
	import '../app.css';
	import ToastHost from '$lib/components/ToastHost.svelte';
	import PaperField from '$lib/components/PaperField.svelte';
	import { navigating } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import PaperIntro from '$lib/components/PaperIntro.svelte';
	import { paper, consumeEnter } from '$lib/paper-transition.svelte';

	let { children } = $props();

	// Turn the page like a sheet of paper between routes (View Transitions API).
	// Browsers without support, and people who prefer reduced motion, just navigate.
	onNavigate((navigation) => {
		// Right after signing in, the paper-lift animation replaces the page turn.
		if (consumeEnter()) {
			paper.enter++;
			return tick().then(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
		}
		if (!document.startViewTransition) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const root = document.documentElement;
		// Browser Back turns the page the other way, like going to the previous page of a book.
		if (navigation.type === 'popstate') root.dataset.turn = 'back';
		return new Promise((resolve) => {
			const t = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
			t.finished.finally(() => delete root.dataset.turn);
		});
	});
</script>

<PaperField />
<PaperIntro />

{#if navigating.to}
	<div class="fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-volt-soft" aria-hidden="true">
		<div
			class="h-full w-1/2 animate-[progress_900ms_ease-in-out_infinite] bg-gradient-to-r from-royal to-volt shadow-[0_0_12px_#4dd8ff]"
		></div>
	</div>
{/if}

<div class="relative z-[1]">
	{@render children()}
</div>
<ToastHost />

<style>
	@keyframes progress {
		0% {
			transform: translateX(-100%);
		}
		100% {
			transform: translateX(300%);
		}
	}
</style>
