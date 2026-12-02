<script lang="ts">
	import type { Snippet } from 'svelte';
	import Logo from '$lib/components/Logo.svelte';
	import { BadgeCheck, BookOpenCheck, Layers3, Sparkles } from '@lucide/svelte';

	let {
		mode,
		children,
		notice
	}: { mode: 'login' | 'register' | 'recovery'; children: Snippet; notice?: Snippet } = $props();

	const features = [
		{ icon: BookOpenCheck, text: 'Notes, lessons and reviewers from every department' },
		{ icon: BadgeCheck, text: 'Published notes from students across every department' },
		{ icon: Sparkles, text: 'AI study material built only from the notes you choose' },
		{ icon: Layers3, text: 'Organized by program, year level, semester and subject' }
	];
</script>

<div class="min-h-dvh lg:grid lg:grid-cols-[0.92fr_1.08fr]">
	<aside class="relative hidden overflow-hidden border-r-2 border-ink bg-board-dark p-10 text-[#dff3ff] lg:flex lg:flex-col xl:p-14">
		<!-- blueprint grid + glow -->
		<div
			class="pointer-events-none absolute inset-0"
			style="background-image:radial-gradient(ellipse 70% 50% at 80% 0%,rgba(77,216,255,.35),transparent 65%),radial-gradient(ellipse 60% 50% at 0% 100%,rgba(63,120,255,.4),transparent 65%),linear-gradient(rgba(143,190,255,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(143,190,255,.14) 1px,transparent 1px),linear-gradient(rgba(143,190,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(143,190,255,.06) 1px,transparent 1px);background-size:100% 100%,100% 100%,96px 96px,96px 96px,16px 16px,16px 16px"
			aria-hidden="true"
		></div>

		<div class="relative z-10">
			<Logo size={34} href="/login" light />
		</div>

		<div class="relative z-10 mt-14 max-w-xl">
			<p class="kicker !text-volt">A community knowledge hub</p>
			<h1 class="display mt-3 text-[2.7rem] leading-[0.98] text-white xl:text-[3.3rem]">
				Every lesson you survive becomes a note someone else needs.
			</h1>
			<p class="mt-5 max-w-lg text-[0.98rem] leading-relaxed text-[#b9d4f5]">
				StudyHub is the study platform for Laguna State Polytechnic University. LSPU students keep notes from class,
				find material from earlier batches, and turn them into something they can actually study.
			</p>
		</div>

		<ul class="relative z-10 mt-9 flex max-w-lg flex-col gap-3">
			{#each features as feature (feature.text)}
				<li class="flex items-start gap-2.5 text-[0.85rem] font-medium text-[#d4e8ff]">
					<span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-volt/60 bg-volt/10 text-volt">
						<feature.icon size={13} strokeWidth={2.3} />
					</span>
					{feature.text}
				</li>
			{/each}
		</ul>

		<div class="relative z-10 mt-auto grid max-w-lg grid-cols-2 gap-4 pt-10">
			<div class="paper-float paper-fold relative rounded-[4px] border-t-[10px] border-t-[#4dd8ff] bg-[#f4f9ff] p-3 pt-4 text-ink shadow-[0_18px_30px_-12px_rgba(0,0,0,.6)] rotate-[-1.6deg]">
				<p class="font-mono text-[0.55rem] font-bold uppercase tracking-[0.1em] text-ink-soft">DBMS101 · Year 2</p>
				<p class="mt-1 font-display text-[1.15rem] font-bold leading-tight">Normalization: 1NF to 3NF</p>
				<p class="mt-2 text-[0.68rem] leading-snug text-ink-mid">The whole key and nothing but the key.</p>
			</div>
			<div class="paper-float paper-fold relative rounded-[4px] border-t-[10px] border-t-[#7ea4ff] bg-[#f4f9ff] p-3 pt-4 text-ink shadow-[0_18px_30px_-12px_rgba(0,0,0,.6)] rotate-[1.8deg]">
				<p class="font-mono text-[0.55rem] font-bold uppercase tracking-[0.1em] text-ink-soft">PHYS101 · Year 1</p>
				<p class="mt-1 font-display text-[1.15rem] font-bold leading-tight">Kinematics formula sheet</p>
				<p class="mt-2 text-[0.68rem] leading-snug text-ink-mid">Pick the equation with one unknown.</p>
			</div>
		</div>

		<p class="relative z-10 mt-8 max-w-md text-[0.65rem] leading-relaxed text-[#8fb2e0]">
			Built for Laguna State Polytechnic University students. Use your LSPU student email,
			for example 0000-0000@lspu.edu.ph. StudyHub is a student community platform, not an official university service.
		</p>
	</aside>

	<main class="flex min-h-dvh flex-col px-4 py-6 sm:px-8 lg:px-12">
		<div class="flex items-center justify-between lg:justify-end">
			<div class="lg:hidden"><Logo size={28} href="/login" /></div>
			<p class="text-[0.75rem] text-ink-soft">
				{#if mode === 'login'}
					New here?
					<a href="/register" class="link">Create an account</a>
				{:else if mode === 'register'}
					Already a member?
					<a href="/login" class="link">Sign in</a>
				{:else}
					<a href="/login" class="link">Back to sign in</a>
				{/if}
			</p>
		</div>

		<div class="flex flex-1 items-center justify-center py-8">
			<div class="w-full max-w-[420px]">
				{#if mode !== 'recovery'}
					<div class="mb-5 flex items-center gap-1 rounded-xl border-2 border-ink bg-paper-card p-1">
						<a href="/login" class="tab flex-1 justify-center" class:is-active={mode === 'login'}>Sign in</a>
						<a href="/register" class="tab flex-1 justify-center" class:is-active={mode === 'register'}>Create account</a>
					</div>
				{/if}

				{#if notice}
					{@render notice()}
				{/if}

				<p class="kicker mb-3 w-full justify-center !text-ink-soft">Laguna State Polytechnic University</p>

				<div class="sheet-stack">
					<div class="card p-5 sm:p-6">
						{@render children()}
					</div>
				</div>

				<p class="mt-6 text-center text-[0.68rem] leading-relaxed text-ink-soft">
					For LSPU students. Keep what you share academic, respectful, and honest. Community notes are not official university material.
				</p>
			</div>
		</div>
	</main>
</div>
