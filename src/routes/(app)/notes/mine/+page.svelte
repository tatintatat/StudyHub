<script lang="ts">
	import type { PageData } from './$types';
	import { Globe, Lock, PenLine, Users } from '@lucide/svelte';
	import NoteCard from '$lib/components/NoteCard.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';

	let { data }: { data: PageData } = $props();

	const tabs = $derived([
		{ key: 'all', label: 'All', count: data.counts.all, href: '/notes/mine' },
		{ key: 'private', label: 'Private', count: data.counts.private, href: '/notes/mine?show=private' },
		{ key: 'shared', label: 'Shared', count: data.counts.shared, href: '/notes/mine?show=shared' }
	]);

	const changedText = $derived(
		data.changed === 'private'
			? 'Moved to private. Only you can see it.'
			: data.changed === 'community'
				? 'Shared with the whole community.'
				: data.changed === 'held'
					? 'Saved. A moderator will check it before others can see it.'
					: data.changed === 'department'
					? 'Shared with your department.'
					: ''
	);
</script>

<svelte:head><title>My Notes · StudyHub</title></svelte:head>

<div class="page-stack">
	<PageHeader
		kicker="Your notebook"
		title="My notes"
		description="Write notes just for yourself, or share the good ones with your department or the whole community. You decide, and you can change it any time."
	>
		<a href="/notes/new" class="btn btn-primary"><PenLine size={15} strokeWidth={2.6} /> Write a note</a>
	</PageHeader>

	{#if changedText}
		<p class="rounded-xl border-2 border-ink bg-[#EEF2FF] px-4 py-2.5 text-sm font-semibold" role="status">{changedText}</p>
	{/if}
	{#if data.error}
		<p class="rounded-xl border-2 border-[#B42318] bg-[#FFF1EF] px-4 py-3 text-sm font-semibold text-[#8f1c12]">{data.error}</p>
	{/if}

	<nav class="flex flex-wrap gap-2" aria-label="Filter my notes">
		{#each tabs as tab (tab.key)}
			<a
				href={tab.href}
				class="tab"
				aria-current={data.show === tab.key ? 'page' : undefined}
				data-active={data.show === tab.key}
			>
				{tab.label} <span class="ml-1 text-xs opacity-70">{tab.count}</span>
			</a>
		{/each}
	</nav>

	{#if data.notes.length === 0}
		<EmptyState
			title={data.show === 'private' ? 'No private notes' : data.show === 'shared' ? 'Nothing shared yet' : 'No notes yet'}
			description="Start with a private note. Share it later when you are happy with it."
		>
			<a href="/notes/new" class="btn btn-primary"><PenLine size={15} /> Write a note</a>
		</EmptyState>
	{:else}
		<ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
			{#each data.notes as note (note.id)}
				<li class="flex flex-col gap-5">
					<NoteCard {note} bookmark={false} />
					<form method="POST" action="/notes/{note.id}?/visibility" class="flex flex-wrap gap-2 px-1 pt-1">
						<input type="hidden" name="back" value="mine" />
						<button
							name="visibility"
							value="private"
							class="btn btn-sm {note.visibility === 'private' ? 'btn-primary' : 'btn-secondary'}"
							aria-pressed={note.visibility === 'private'}
						>
							<Lock size={14} /> Private
						</button>
						<button
							name="visibility"
							value="department"
							class="btn btn-sm {note.visibility === 'department' ? 'btn-primary' : 'btn-secondary'}"
							aria-pressed={note.visibility === 'department'}
						>
							<Users size={14} /> Department
						</button>
						<button
							name="visibility"
							value="community"
							class="btn btn-sm {note.visibility === 'community' ? 'btn-primary' : 'btn-secondary'}"
							aria-pressed={note.visibility === 'community'}
						>
							<Globe size={14} /> Community
						</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</div>
