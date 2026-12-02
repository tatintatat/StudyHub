<script lang="ts">
	import { enhance } from '$app/forms';
	import { fly, scale, slide } from 'svelte/transition';
	import { Check, ChevronDown, FolderOpen, FolderPlus, MessageCircle, Pencil, Plus, Trash2, Users } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import PresenceDot from '$lib/components/PresenceDot.svelte';
	import { realtime } from '$lib/stores/realtime.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { FolderWithCards } from './+page.server';

	type Person = { id: string; full_name: string; avatar_color: string | null; role: string };
	let { data }: { data: { folders: FolderWithCards[]; people: Person[] } } = $props();

	let openId = $state<string | null>(null);
	let renamingId = $state<string | null>(null);
	let creating = $state(false);
	let cardSubject = $state('');
	let flipped = $state<Set<string>>(new Set());

	const totalCards = $derived(data.folders.reduce((n, f) => n + f.flashcards.length, 0));
	const onlinePeople = $derived(data.people.filter((p) => realtime.isOnline(p.id)));
	const offlinePeople = $derived(data.people.filter((p) => !realtime.isOnline(p.id)).slice(0, 6));

	// Shared enhance: toast on failure, reset on success, keep UI in place (no reload).
	const run =
		(onOk?: () => void): SubmitFunction =>
		() =>
			async ({ result, update }) => {
				if (result.type === 'failure') toast.error((result.data?.error as string) ?? 'Something went wrong.');
				if (result.type === 'success') onOk?.();
				await update({ reset: result.type === 'success' });
			};

	function toggleFlip(id: string) {
		const next = new Set(flipped);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		flipped = next;
	}
</script>

<svelte:head><title>Community · StudyHub</title></svelte:head>

<PageHeader kicker="Study together" title="Community" description="Organise flashcards into subject folders, and see who is online to study with right now.">
	<button type="button" class="btn btn-primary" onclick={() => (creating = !creating)} aria-expanded={creating}>
		<FolderPlus size={16} /> New subject
	</button>
</PageHeader>

<div class="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
	<div class="flex min-w-0 flex-col gap-5">
		{#if creating}
			<form class="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end" method="POST" action="?/createSubject" transition:slide={{ duration: 200 }}
				use:enhance={run(() => (creating = false))}>
				<div class="flex-1">
					<label class="label" for="new-subject">Subject name</label>
					<input id="new-subject" name="name" class="input" placeholder="e.g. Mathematics" maxlength="80" required />
				</div>
				<button class="btn btn-primary" type="submit"><Plus size={16} /> Create</button>
			</form>
		{/if}

		<!-- Add flashcard: subject FIRST, and required -->
		<form class="card grid gap-3 p-4 sm:grid-cols-2" method="POST" action="?/addCard" use:enhance={run()}>
			<div class="sm:col-span-2 flex items-center justify-between gap-2">
				<h2 class="font-display text-lg font-extrabold">Add a flashcard</h2>
				<span class="text-xs text-ink-soft">{totalCards} card{totalCards === 1 ? '' : 's'} in {data.folders.length} subject{data.folders.length === 1 ? '' : 's'}</span>
			</div>
			<div class="sm:col-span-2">
				<label class="label" for="card-subject">1 · Subject (required)</label>
				<div class="flex gap-2">
					<select id="card-subject" name="subject_id" class="input flex-1" required bind:value={cardSubject}>
						<option value="" disabled>Select a subject…</option>
						{#each data.folders as f (f.id)}<option value={f.id}>{f.name}</option>{/each}
					</select>
					<button type="button" class="btn btn-secondary" onclick={() => (creating = true)}><FolderPlus size={15} /> New</button>
				</div>
				{#if data.folders.length === 0}<p class="mt-1.5 text-xs text-ink-soft">Create your first subject to start adding flashcards.</p>{/if}
			</div>
			<div>
				<label class="label" for="card-front">2 · Question</label>
				<input id="card-front" name="front" class="input" maxlength="600" required disabled={!cardSubject} placeholder={cardSubject ? 'What is the derivative of x²?' : 'Choose a subject first'} />
			</div>
			<div>
				<label class="label" for="card-back">Answer</label>
				<input id="card-back" name="back" class="input" maxlength="1200" required disabled={!cardSubject} placeholder={cardSubject ? '2x' : 'Choose a subject first'} />
			</div>
			<div class="sm:col-span-2"><button class="btn btn-primary" type="submit" disabled={!cardSubject}><Plus size={16} /> Add to subject</button></div>
		</form>

		<!-- Subject folders -->
		{#if data.folders.length === 0}
			<EmptyState title="No subjects yet" description="Flashcards live inside subjects, like files inside folders. Create a subject to begin." icon={FolderOpen}>
				<button type="button" class="btn btn-primary" onclick={() => (creating = true)}><FolderPlus size={16} /> Create a subject</button>
			</EmptyState>
		{:else}
			<ul class="grid gap-4 sm:grid-cols-2" aria-label="Subjects">
				{#each data.folders as f, i (f.id)}
					{@const open = openId === f.id}
					<li class="card overflow-hidden {open ? 'sm:col-span-2' : ''}" style="border-top:10px solid {f.color}" in:fly={{ y: 14, duration: 220, delay: i * 40 }}>
						<div class="flex items-center gap-3 p-3">
							<button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open} onclick={() => (openId = open ? null : f.id)}>
								<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink" style="background:{f.color}"><FolderOpen size={20} /></span>
								<span class="min-w-0">
									<span class="block truncate font-display text-lg font-extrabold">{f.name}</span>
									<span class="text-xs text-ink-soft">{f.flashcards.length} flashcard{f.flashcards.length === 1 ? '' : 's'} · {f.flashcards.filter((c) => c.mastered).length} mastered</span>
								</span>
								<ChevronDown size={18} class="ml-auto shrink-0 transition-transform duration-200 {open ? 'rotate-180' : ''}" />
							</button>
							<button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Rename {f.name}" onclick={() => (renamingId = renamingId === f.id ? null : f.id)}><Pencil size={15} /></button>
							<form method="POST" action="?/deleteSubject" use:enhance={run()}
								onsubmit={(e) => { if (!confirm(`Delete “${f.name}” and its ${f.flashcards.length} flashcard(s)? This cannot be undone.`)) e.preventDefault(); }}>
								<input type="hidden" name="id" value={f.id} />
								<button class="btn btn-ghost btn-icon btn-sm" aria-label="Delete {f.name}" type="submit"><Trash2 size={15} /></button>
							</form>
						</div>

						{#if renamingId === f.id}
							<form class="flex gap-2 border-t-2 border-dashed border-ink/20 p-3" method="POST" action="?/renameSubject" transition:slide={{ duration: 160 }} use:enhance={run(() => (renamingId = null))}>
								<input type="hidden" name="id" value={f.id} />
								<input name="name" class="input flex-1" value={f.name} maxlength="80" required aria-label="New name for {f.name}" />
								<button class="btn btn-primary btn-sm" type="submit"><Check size={15} /> Save</button>
							</form>
						{/if}

						{#if open}
							<div class="border-t-2 border-ink bg-paper p-3" transition:slide={{ duration: 240 }}>
								<form class="mb-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" method="POST" action="?/addCard" use:enhance={run()}>
									<input type="hidden" name="subject_id" value={f.id} />
									<input name="front" class="input" placeholder="Question" maxlength="600" required aria-label="Question" />
									<input name="back" class="input" placeholder="Answer" maxlength="1200" required aria-label="Answer" />
									<button class="btn btn-primary" type="submit"><Plus size={15} /> Add</button>
								</form>
								{#if f.flashcards.length === 0}
									<p class="py-6 text-center text-sm text-ink-soft">This subject is empty. Add the first flashcard above.</p>
								{:else}
									<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
										{#each f.flashcards as c (c.id)}
											<li class="relative" in:scale={{ start: 0.94, duration: 180 }}>
												<button type="button" class="block h-36 w-full [perspective:900px]" aria-label="Flip flashcard: {c.front}" onclick={() => toggleFlip(c.id)}>
													<span class="relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] {flipped.has(c.id) ? '[transform:rotateY(180deg)]' : ''}">
														<span class="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-ink bg-white p-3 text-center text-sm font-semibold [backface-visibility:hidden]">
															<span class="text-[0.65rem] font-bold uppercase tracking-wider text-ink-faint">Question</span>{c.front}
														</span>
														<span class="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-ink p-3 text-center text-sm font-semibold [backface-visibility:hidden] [transform:rotateY(180deg)]" style="background:{f.color}">
															<span class="text-[0.65rem] font-bold uppercase tracking-wider text-ink-mid">Answer</span>{c.back}
														</span>
													</span>
												</button>
												<div class="absolute right-1.5 top-1.5 flex gap-1">
													<form method="POST" action="?/toggleMastered" use:enhance={run()}>
														<input type="hidden" name="id" value={c.id} /><input type="hidden" name="mastered" value={String(!c.mastered)} />
														<button class="flex h-7 w-7 items-center justify-center rounded-md border-2 border-ink {c.mastered ? 'bg-leaf' : 'bg-white'}" aria-label={c.mastered ? 'Mark as learning' : 'Mark as mastered'} type="submit"><Check size={14} /></button>
													</form>
													<form method="POST" action="?/deleteCard" use:enhance={run()}>
														<input type="hidden" name="id" value={c.id} />
														<button class="flex h-7 w-7 items-center justify-center rounded-md border-2 border-ink bg-white" aria-label="Delete flashcard" type="submit"><Trash2 size={13} /></button>
													</form>
												</div>
											</li>
										{/each}
									</ul>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<!-- Presence: same store as Messages, so status can never disagree -->
	<aside class="card h-fit p-4" aria-label="Students online">
		<h2 class="mb-3 flex items-center gap-2 font-display text-lg font-extrabold"><Users size={18} /> Online now <span class="count">{onlinePeople.length}</span></h2>
		{#snippet person(p: Person)}
			<li class="flex items-center gap-3 py-1.5">
				<span class="relative shrink-0"><Avatar name={p.full_name} color={p.avatar_color} size={36} /><PresenceDot userId={p.id} /></span>
				<span class="min-w-0 flex-1 truncate text-sm font-semibold">{p.full_name}</span>
				<a class="btn btn-ghost btn-icon btn-sm" href="/messages?with={p.id}" aria-label="Message {p.full_name}"><MessageCircle size={15} /></a>
			</li>
		{/snippet}
		{#if onlinePeople.length === 0}
			<p class="text-sm text-ink-soft">{realtime.connected ? 'Nobody else is online right now.' : 'Connecting…'}</p>
		{:else}
			<ul class="divide-y-2 divide-dashed divide-ink/15">{#each onlinePeople as p (p.id)}{@render person(p)}{/each}</ul>
		{/if}
		{#if offlinePeople.length}
			<h3 class="mb-1 mt-4 text-xs font-bold uppercase tracking-wider text-ink-faint">Offline</h3>
			<ul class="divide-y-2 divide-dashed divide-ink/15">{#each offlinePeople as p (p.id)}{@render person(p)}{/each}</ul>
		{/if}
	</aside>
</div>
