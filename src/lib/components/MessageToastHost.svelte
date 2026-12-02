<script lang="ts">
	import { fly } from 'svelte/transition';
	import { X } from '@lucide/svelte';
	import Avatar from './Avatar.svelte';
	import { realtime } from '$lib/stores/realtime.svelte';
</script>

<div class="pointer-events-none fixed inset-x-4 top-20 z-[90] flex flex-col items-end gap-2 sm:left-auto sm:right-6">
	{#each realtime.toasts as t (t.id)}
		<div class="pointer-events-auto relative w-full max-w-sm" role="status" aria-live="polite" transition:fly={{ x: 40, duration: 220 }}>
			<a
				href="/messages?with={t.senderId}"
				class="flex items-center gap-3 rounded-xl border-2 border-ink bg-paper-card py-2.5 pl-3 pr-10 shadow-[var(--shadow-pop-sm)] transition hover:-translate-y-0.5"
				onclick={() => realtime.dismissToast(t.id)}
			>
				<Avatar name={t.senderName} color={t.senderColor} size={38} />
				<span class="min-w-0 flex-1">
					<span class="block truncate text-sm font-bold">{t.senderName}</span>
					<span class="block truncate text-xs text-ink-soft">{t.preview}</span>
				</span>
			</a>
			<button type="button" class="absolute right-2 top-2 rounded p-1 text-ink-soft hover:bg-black/5" aria-label="Dismiss" onclick={() => realtime.dismissToast(t.id)}>
				<X size={15} />
			</button>
		</div>
	{/each}
</div>
