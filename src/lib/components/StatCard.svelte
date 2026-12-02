<script lang="ts">
	import type { Component } from 'svelte';

	let {
		label,
		value,
		icon: Icon,
		hint,
		tint = '#BFE9FF'
	}: { label: string; value: string | number; icon: Component; hint?: string; tint?: string } = $props();
</script>

<div class="card flex items-center gap-3 p-3 sm:p-4">
	<span
		class="flex h-10 w-10 shrink-0 items-center sm:h-11 sm:w-11 justify-center rounded-lg border-2 border-ink"
		style="background:{tint}"
	>
		<Icon size={19} />
	</span>
	<div class="min-w-0">
		<div class="stat-value">{value}</div>
		<div class="mt-1 text-[0.68rem] font-bold uppercase leading-tight tracking-[0.06em] text-ink-soft sm:text-[0.72rem] sm:tracking-[0.08em]">{label}</div>
		{#if hint}<div class="mt-0.5 text-[0.72rem] leading-tight text-ink-faint">{hint}</div>{/if}
	</div>
</div>
