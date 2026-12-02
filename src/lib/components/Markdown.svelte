<script lang="ts">
	import { renderMarkdown } from '$lib/markdown';

	let { content, class: className = '' }: { content: string | null | undefined; class?: string } = $props();
</script>

<div class="prose-studyhub min-w-0 max-w-full {className}">
	{@html renderMarkdown(content)}
</div>

<style>
	:global(.prose-studyhub .task-list) {
		list-style: none;
		padding-left: 0;
	}
	:global(.prose-studyhub .task) {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}
	:global(.prose-studyhub .task-box) {
		display: inline-flex;
		flex: 0 0 18px;
		width: 18px;
		height: 18px;
		margin-top: 0.3rem;
		align-items: center;
		justify-content: center;
		border: 2px solid var(--color-ink);
		border-radius: 3px;
		background: #fff;
		font-size: 0.7rem;
		font-weight: 700;
	}
	:global(.prose-studyhub .task.is-done .task-box) {
		background: var(--color-volt);
	}
	:global(.prose-studyhub pre::before) {
		content: attr(data-lang);
		display: block;
		margin-bottom: 0.5rem;
		font-size: 0.65rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #B7C8E6;
	}
</style>
