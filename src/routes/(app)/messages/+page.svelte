<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { ArrowLeft, Bell, BellOff, Search, Send } from '@lucide/svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import PresenceDot from '$lib/components/PresenceDot.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { realtime } from '$lib/stores/realtime.svelte';
	import { getSupabaseBrowserClient } from '$lib/supabase/client';
	import { toast } from '$lib/stores/toast.svelte';
	import { relativeTime } from '$lib/utils';
	import type { Message } from '$lib/types';

	type Person = { id: string; full_name: string; avatar_color: string | null; role: string };
	let { data }: { data: { people: Person[]; recent: Message[]; with: string | null; profile: { id: string } } } = $props();

	const supabase = getSupabaseBrowserClient();
	const me = $derived(data.profile.id);

	// svelte-ignore state_referenced_locally
	let messages = $state<Message[]>([...data.recent]);
	// svelte-ignore state_referenced_locally
	let activeId = $state<string | null>(data.with);
	let draft = $state('');
	let query = $state('');
	let sending = $state(false);
	let scroller = $state<HTMLElement | null>(null);

	const people = $derived(new Map(data.people.map((p) => [p.id, p])));

	const conversations = $derived.by(() => {
		const map = new Map<string, { partner: string; last: Message; unread: number }>();
		for (const m of messages) {
			const partner = m.sender_id === me ? m.receiver_id : m.sender_id;
			const entry = map.get(partner) ?? { partner, last: m, unread: 0 };
			if (m.created_at >= entry.last.created_at) entry.last = m;
			if (m.receiver_id === me && !m.read_at) entry.unread += 1;
			map.set(partner, entry);
		}
		return [...map.values()].sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
	});

	const searchResults = $derived(
		query.trim().length < 1
			? []
			: data.people.filter((p) => p.full_name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)
	);

	const thread = $derived(
		activeId ? messages.filter((m) => m.sender_id === activeId || m.receiver_id === activeId) : []
	);
	const partner = $derived(activeId ? people.get(activeId) : undefined);

	function merge(incoming: Message[]) {
		const seen = new Map(messages.map((m) => [m.id, m]));
		for (const m of incoming) seen.set(m.id, m);
		messages = [...seen.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
	}

	async function scrollDown() {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
	}

	async function markRead(partnerId: string) {
		const stamp = new Date().toISOString();
		const hadUnread = messages.some((m) => m.sender_id === partnerId && !m.read_at);
		if (!hadUnread) return;
		messages = messages.map((m) => (m.sender_id === partnerId && !m.read_at ? { ...m, read_at: stamp } : m));
		await supabase.rpc('mark_conversation_read', { partner: partnerId });
		await realtime.refreshUnread();
	}

	async function open(id: string) {
		if (!/^[0-9a-f-]{36}$/i.test(id) || id === me) return;
		activeId = id;
		realtime.activePartner = id;
		history.replaceState(history.state, '', `/messages?with=${id}`);
		const { data: rows } = await supabase
			.from('messages')
			.select('*')
			.or(`and(sender_id.eq.${me},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${me})`)
			.order('created_at', { ascending: false })
			.limit(200);
		if (rows) merge(rows as Message[]);
		await markRead(id);
		await scrollDown();
	}

	function back() {
		activeId = null;
		realtime.activePartner = null;
		history.replaceState(history.state, '', '/messages');
	}

	async function send(event: SubmitEvent) {
		event.preventDefault();
		const body = draft.trim();
		if (!body || !activeId || sending) return;
		if (body.length > 2000) {
			toast.error('Messages can be up to 2,000 characters.');
			return;
		}
		sending = true;
		const { data: row, error } = await supabase
			.from('messages')
			.insert({ sender_id: me, receiver_id: activeId, body })
			.select()
			.single();
		sending = false;
		if (error || !row) {
			toast.error('Message could not be sent. Please try again.');
			return;
		}
		draft = '';
		merge([row as Message]);
		await scrollDown();
	}

	onMount(() => {
		// Live: every incoming message lands here the instant the realtime hub receives it.
		const off = realtime.onMessage(async (m) => {
			merge([m]);
			if (m.sender_id === activeId) {
				await markRead(m.sender_id);
				await scrollDown();
			}
		});
		if (data.with) void open(data.with);
		return () => {
			off();
			realtime.activePartner = null;
		};
	});
</script>

<svelte:head><title>Messages · StudyHub</title></svelte:head>

<PageHeader kicker="Chat" title="Messages" description="Realtime conversations with other students. Your online status is the same everywhere.">
	<button
		type="button"
		class="btn btn-secondary btn-sm"
		onclick={() => realtime.setSound(!realtime.soundEnabled)}
		aria-pressed={realtime.soundEnabled}
	>
		{#if realtime.soundEnabled}<Bell size={15} /> Sound on{:else}<BellOff size={15} /> Sound off{/if}
	</button>
</PageHeader>

<div class="card grid h-[min(72dvh,720px)] overflow-hidden lg:grid-cols-[340px_1fr]">
	<!-- conversation list -->
	<section class="flex min-h-0 flex-col border-ink lg:border-r-[3px] {activeId ? 'hidden lg:flex' : 'flex'}" aria-label="Conversations">
		<div class="border-b-2 border-ink p-3">
			<label class="flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-white px-3">
				<Search size={16} aria-hidden="true" />
				<input
					class="min-w-0 flex-1 border-none bg-transparent text-sm outline-none"
					placeholder="Find a student to message"
					aria-label="Find a student to message"
					bind:value={query}
				/>
			</label>
		</div>
		<div class="min-h-0 flex-1 overflow-y-auto">
			{#if searchResults.length}
				{#each searchResults as p (p.id)}
					<button type="button" class="flex w-full items-center gap-3 border-b-2 border-dashed border-ink/15 px-3 py-3 text-left hover:bg-paper-deep" onclick={() => { query = ''; void open(p.id); }}>
						<span class="relative"><Avatar name={p.full_name} color={p.avatar_color} size={40} /><PresenceDot userId={p.id} /></span>
						<span class="truncate text-sm font-bold">{p.full_name}</span>
					</button>
				{/each}
			{:else if conversations.length === 0}
				<p class="p-6 text-center text-sm text-ink-soft">No conversations yet. Search for a student above to say hi.</p>
			{:else}
				{#each conversations as c (c.partner)}
					{@const p = people.get(c.partner)}
					<button
						type="button"
						class="flex w-full items-center gap-3 border-b-2 border-dashed border-ink/15 px-3 py-3 text-left transition hover:bg-paper-deep {activeId === c.partner ? 'bg-volt-soft' : ''}"
						onclick={() => open(c.partner)}
					>
						<span class="relative shrink-0"><Avatar name={p?.full_name} color={p?.avatar_color} size={44} /><PresenceDot userId={c.partner} /></span>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-2">
								<span class="truncate text-sm {c.unread ? 'font-extrabold' : 'font-bold'}">{p?.full_name ?? 'Student'}</span>
								<span class="shrink-0 text-[0.7rem] text-ink-faint">{relativeTime(c.last.created_at)}</span>
							</span>
							<span class="block truncate text-xs {c.unread ? 'font-bold text-ink' : 'text-ink-soft'}">
								{c.last.sender_id === me ? 'You: ' : ''}{c.last.body}
							</span>
						</span>
						{#if c.unread}<span class="count">{c.unread}</span>{/if}
					</button>
				{/each}
			{/if}
		</div>
	</section>

	<!-- thread -->
	<section class="flex min-h-0 flex-col {activeId ? 'flex' : 'hidden lg:flex'}" aria-label="Conversation">
		{#if activeId}
			<header class="flex items-center gap-3 border-b-2 border-ink px-3 py-2.5">
				<button type="button" class="btn btn-ghost btn-icon lg:hidden" aria-label="Back to conversations" onclick={back}><ArrowLeft size={18} /></button>
				<span class="relative"><Avatar name={partner?.full_name} color={partner?.avatar_color} size={40} /><PresenceDot userId={activeId} /></span>
				<div class="min-w-0">
					<p class="truncate text-sm font-bold">{partner?.full_name ?? 'Student'}</p>
					<p class="text-xs {realtime.isOnline(activeId) ? 'font-bold text-leaf-deep' : 'text-ink-faint'}">
						{realtime.isOnline(activeId) ? 'Online now' : 'Offline'}
					</p>
				</div>
			</header>
			<div bind:this={scroller} class="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto bg-paper px-4 py-4">
				{#each thread as m (m.id)}
					<div class="flex {m.sender_id === me ? 'justify-end' : 'justify-start'}">
						<p class="max-w-[78%] whitespace-pre-wrap break-words rounded-2xl border-2 border-ink px-3 py-2 text-sm {m.sender_id === me ? 'bg-volt' : 'bg-white'}" title={relativeTime(m.created_at)}>{m.body}</p>
					</div>
				{:else}
					<p class="m-auto text-sm text-ink-soft">No messages yet — say hello.</p>
				{/each}
			</div>
			<form class="flex items-center gap-2 border-t-2 border-ink p-3" onsubmit={send}>
				<input class="input flex-1" placeholder="Write a message" aria-label="Message" maxlength="2000" bind:value={draft} autocomplete="off" />
				<button class="btn btn-primary" type="submit" disabled={!draft.trim() || sending}><Send size={16} /> Send</button>
			</form>
		{:else}
			<div class="m-auto p-6">
				<EmptyState title="Pick a conversation" description="Choose someone on the left, or search for a student to start chatting." />
			</div>
		{/if}
	</section>
</div>
