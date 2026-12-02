<script lang="ts">
	import { enhance } from '$app/forms';
	import { onDestroy } from 'svelte';
	import { fly } from 'svelte/transition';
	import { BrainCircuit, CheckCircle2, ClipboardCheck, Clock, FolderOpen, Layers, Pause, Play, RotateCcw, Save, Sparkles } from '@lucide/svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import { relativeTime } from '$lib/utils';
	import type { StudySubject } from '$lib/types';

	let {
		data
	}: {
		data: {
			folders: (StudySubject & { flashcards: { count: number }[] })[];
			stats: { subjects: number; cards: number; mastered: number; quizzes: number; minutes: number };
			sessions: { id: string; minutes: number; created_at: string; subject: { name: string } | null }[];
		};
	} = $props();

	const presets = [25, 45, 60, 90];
	let preset = $state(25);
	let remaining = $state(25 * 60);
	let running = $state(false);
	let subjectId = $state('');
	let tick: ReturnType<typeof setInterval> | null = null;
	let endAt = 0;

	const total = $derived(preset * 60);
	const progress = $derived(1 - remaining / total);
	const clock = $derived(`${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`);
	const studiedMinutes = $derived(Math.max(0, Math.round((total - remaining) / 60)));
	const R = 88;
	const C = 2 * Math.PI * R;

	function stop() {
		if (tick) clearInterval(tick);
		tick = null;
		running = false;
	}
	function toggle() {
		if (running) return stop();
		endAt = Date.now() + remaining * 1000; // wall-clock based: stays accurate in background tabs
		running = true;
		tick = setInterval(() => {
			remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
			if (remaining === 0) {
				stop();
				toast.success('Focus session complete — save it to your log.');
			}
		}, 250);
	}
	function reset() {
		stop();
		remaining = preset * 60;
	}
	function setPreset(m: number) {
		stop();
		preset = m;
		remaining = m * 60;
	}
	onDestroy(stop);
</script>

<svelte:head><title>Education · StudyHub</title></svelte:head>

<PageHeader kicker="Learn" title="Education hub" description="Your subjects, flashcards, focus time and AI study tools in one place." >
	<a class="btn btn-secondary" href="/community"><FolderOpen size={16} /> Manage subjects</a>
	<a class="btn btn-primary" href="/study"><Sparkles size={16} /> AI Study</a>
</PageHeader>

<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
	<StatCard label="Subjects" value={data.stats.subjects} icon={FolderOpen} tint="#BFE0FF" />
	<StatCard label="Flashcards" value={data.stats.cards} icon={Layers} tint="#D6DDFF" />
	<StatCard label="Mastered" value={data.stats.mastered} icon={CheckCircle2} tint="#BDEBCB" />
	<StatCard label="Minutes focused" value={data.stats.minutes} icon={Clock} tint="#BFE9FF" />
</div>

<div class="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
	<section class="card flex flex-col items-center gap-5 p-6" aria-label="Focus timer">
		<h2 class="flex items-center gap-2 self-start font-display text-xl font-extrabold"><Clock size={20} /> Focus timer</h2>
		<div class="relative h-[200px] w-[200px]" role="timer" aria-live="off" aria-label="Time remaining {clock}">
			<svg width="200" height="200" viewBox="0 0 200 200" class="-rotate-90">
				<circle cx="100" cy="100" r={R} fill="none" stroke="#D3E4FB" stroke-width="12" />
				<circle cx="100" cy="100" r={R} fill="none" stroke="#2F4FD8" stroke-width="12" stroke-linecap="round" stroke-dasharray={C} stroke-dashoffset={C * (1 - progress)} class="transition-[stroke-dashoffset] duration-300" />
			</svg>
			<div class="absolute inset-0 flex flex-col items-center justify-center">
				<span class="font-display text-5xl font-extrabold tabular-nums">{clock}</span>
				<span class="text-xs font-bold uppercase tracking-wider text-ink-soft">{running ? 'Focusing' : remaining === 0 ? 'Done' : 'Ready'}</span>
			</div>
		</div>
		<div class="flex items-center gap-3">
			<button class="btn btn-secondary btn-icon" onclick={reset} aria-label="Reset timer"><RotateCcw size={18} /></button>
			<button class="btn btn-primary btn-lg" onclick={toggle} disabled={remaining === 0}>{#if running}<Pause size={18} /> Pause{:else}<Play size={18} /> Start{/if}</button>
		</div>
		<div class="flex flex-wrap justify-center gap-2" role="group" aria-label="Session length">
			{#each presets as m (m)}
				<button class="chip {preset === m ? 'bg-volt' : ''}" aria-pressed={preset === m} onclick={() => setPreset(m)}>{m} min</button>
			{/each}
		</div>
		<form class="flex w-full flex-col gap-2 sm:flex-row" method="POST" action="?/logSession"
			use:enhance={() => async ({ result, update }) => {
				if (result.type === 'failure') toast.error((result.data?.error as string) ?? 'Could not save.');
				if (result.type === 'success') { toast.success('Session saved.'); reset(); }
				await update({ reset: false });
			}}>
			<input type="hidden" name="minutes" value={studiedMinutes} />
			<select name="subject_id" class="input flex-1" bind:value={subjectId} aria-label="Subject for this session">
				<option value="">No subject</option>
				{#each data.folders as f (f.id)}<option value={f.id}>{f.name}</option>{/each}
			</select>
			<button class="btn btn-ink" type="submit" disabled={studiedMinutes < 1}><Save size={16} /> Save {studiedMinutes} min</button>
		</form>
	</section>

	<div class="flex flex-col gap-6">
		<section class="card p-5" aria-label="Subjects">
			<div class="mb-3 flex items-center justify-between"><h2 class="font-display text-xl font-extrabold">Your subjects</h2><a class="text-sm font-bold underline" href="/community">Open folders</a></div>
			{#if data.folders.length === 0}
				<p class="text-sm text-ink-soft">No subjects yet. Create one in Community to start building flashcards.</p>
			{:else}
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each data.folders as f, i (f.id)}
						<li in:fly={{ y: 10, delay: i * 30, duration: 180 }}>
							<a href="/community" class="flex items-center gap-3 rounded-lg border-2 border-ink p-2.5 transition hover:-translate-y-0.5" style="background:{f.color}">
								<Layers size={18} /><span class="min-w-0 flex-1 truncate text-sm font-bold">{f.name}</span>
								<span class="text-xs font-bold">{f.flashcards[0]?.count ?? 0}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="card p-5" aria-label="Study tools">
			<h2 class="mb-3 font-display text-xl font-extrabold">Study tools</h2>
			<div class="grid gap-2 sm:grid-cols-2">
				<a class="btn btn-secondary justify-start" href="/study"><BrainCircuit size={16} /> AI reviewers &amp; quizzes</a>
				<a class="btn btn-secondary justify-start" href="/study/history"><ClipboardCheck size={16} /> Quiz history ({data.stats.quizzes})</a>
			</div>
		</section>

		<section class="card p-5" aria-label="Recent sessions">
			<h2 class="mb-3 font-display text-xl font-extrabold">Recent sessions</h2>
			{#if data.sessions.length === 0}
				<p class="text-sm text-ink-soft">No sessions yet. Finish a focus block and save it.</p>
			{:else}
				<ul class="divide-y-2 divide-dashed divide-ink/15">
					{#each data.sessions as s (s.id)}
						<li class="flex items-center gap-3 py-2 text-sm"><CheckCircle2 size={16} class="text-leaf-deep" /><span class="flex-1 truncate font-semibold">{s.subject?.name ?? 'General study'}</span><span>{s.minutes} min</span><span class="text-xs text-ink-faint">{relativeTime(s.created_at)}</span></li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</div>
