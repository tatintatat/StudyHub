<script lang="ts">
	import { onMount } from 'svelte';
	import { paper } from '$lib/paper-transition.svelte';

	// 1) "open": the first time the site is opened in a tab, a paper cover turns open like a
	//    notebook. It is pure CSS driven by <html data-intro="open"> (set before first paint in
	//    app.html), so it never flashes the page and never depends on JavaScript finishing.
	// 2) "enter": after signing in, three sheets lift away one after another.
	let phase = $state<'idle' | 'cover' | 'leave'>('idle');
	let token = 0;

	const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

	async function runEnter() {
		const mine = ++token;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		phase = 'cover';
		await wait(reduced ? 250 : 750);
		if (mine !== token) return;
		phase = 'leave';
		await wait(reduced ? 300 : 1550);
		if (mine !== token) return;
		phase = 'idle';
	}

	$effect(() => {
		if (paper.enter > 0) runEnter();
	});

	onMount(() => {
		// Remove the attribute once the CSS intro has played so it cannot replay.
		const root = document.documentElement;
		if (root.dataset.intro) setTimeout(() => delete root.dataset.intro, 3200);
	});
</script>

{#snippet logo(size: number)}
	<svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
		<defs>
			<linearGradient id="pi-g-{size}" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#7be8ff" />
				<stop offset="1" stop-color="#4da3ff" />
			</linearGradient>
		</defs>
		<path d="M7 4h18l9 9v23a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="url(#pi-g-{size})" stroke="#08183a" stroke-width="2.4" stroke-linejoin="round" />
		<path d="M25 4v7a2 2 0 0 0 2 2h7" fill="#eaf6ff" stroke="#08183a" stroke-width="2.4" stroke-linejoin="round" />
		<path d="M11 21h6l3 4h6M11 29h5" fill="none" stroke="#08183a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
		<circle cx="27" cy="25" r="2.6" fill="#08183a" />
	</svg>
{/snippet}

<!-- Opening cover (first visit in this tab) -->
<div class="pi" aria-hidden="true">
	<div class="pi-scene">
		<div class="pi-sheet s3"><div class="face front ruled"></div><div class="face back ruled"></div></div>
		<div class="pi-sheet s2"><div class="face front ruled"></div><div class="face back ruled"></div></div>
		<div class="pi-sheet s1">
			<div class="face front cover">
				<div class="cover-inner">
					<span class="cover-logo">{@render logo(84)}</span>
					<span class="cover-title font-display">Study<b>Hub</b></span>
					<span class="cover-line"></span>
					<span class="cover-tag">Notes, shared on paper</span>
				</div>
			</div>
			<div class="face back ruled"></div>
		</div>
		<div class="pi-shade"></div>
	</div>
</div>

<!-- After sign-in -->
{#if phase !== 'idle'}
	<div class="pe {phase}" aria-hidden="true">
		<div class="pe-sheet p3"></div>
		<div class="pe-sheet p2"></div>
		<div class="pe-sheet p1">
			<div class="pe-center">
				<span class="pe-logo">{@render logo(64)}</span>
				<span class="pe-text font-display">Opening your board</span>
				<span class="pe-dots"><i></i><i></i><i></i></span>
			</div>
		</div>
	</div>
{/if}

<style>
	/* ---------- Opening cover ---------- */
	.pi {
		display: none;
		position: fixed;
		inset: 0;
		z-index: 300;
		pointer-events: none;
		overflow: hidden;
	}
	:global(:root[data-intro='open']) .pi {
		display: block;
		animation: pi-gone 0s linear 3.1s forwards;
	}
	.pi-scene {
		position: absolute;
		inset: 0;
		perspective: 2400px;
		perspective-origin: 22% 50%;
	}
	.pi-sheet {
		position: absolute;
		inset: 0;
		transform-origin: left center;
		transform-style: preserve-3d;
		will-change: transform;
		animation: pi-turn 1.25s cubic-bezier(0.6, 0.02, 0.2, 1) both;
	}
	.pi-sheet.s1 { animation-delay: 1.05s; z-index: 3; }
	.pi-sheet.s2 { animation-delay: 1.2s; z-index: 2; }
	.pi-sheet.s3 { animation-delay: 1.35s; z-index: 1; }

	.face {
		position: absolute;
		inset: 0;
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
		background: var(--color-paper-card, #f9fbff);
		border-right: 3px solid var(--color-ink, #08183a);
		box-shadow: inset -22px 0 30px -22px rgba(8, 24, 58, 0.28);
	}
	.face.back {
		transform: rotateY(180deg);
		box-shadow: inset 22px 0 30px -22px rgba(8, 24, 58, 0.25);
	}
	.ruled {
		background-image:
			linear-gradient(90deg, transparent 56px, rgba(47, 79, 216, 0.35) 56px, rgba(47, 79, 216, 0.35) 58px, transparent 58px),
			repeating-linear-gradient(180deg, transparent 0 35px, rgba(77, 163, 255, 0.28) 35px 36px);
		background-color: var(--color-paper-card, #f9fbff);
	}

	.cover {
		display: grid;
		place-items: center;
		background:
			radial-gradient(120% 90% at 20% 10%, rgba(255, 255, 255, 0.55), transparent 55%),
			linear-gradient(135deg, #8aeaff 0%, #4da3ff 55%, #2f6fe8 100%);
	}
	.cover::before {
		/* folded corner */
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		width: clamp(46px, 9vw, 92px);
		aspect-ratio: 1;
		background: linear-gradient(225deg, var(--color-paper, #eaf3ff) 50%, #bcd6f7 50%);
		border-left: 3px solid var(--color-ink, #08183a);
		border-bottom: 3px solid var(--color-ink, #08183a);
		border-bottom-left-radius: 6px;
		box-shadow: -6px 6px 12px -6px rgba(8, 24, 58, 0.35);
	}
	.cover-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.9rem;
		color: var(--color-ink, #08183a);
		text-align: center;
		padding: 0 1.5rem;
	}
	.cover-logo {
		display: grid;
		filter: drop-shadow(5px 6px 0 rgba(8, 24, 58, 0.9));
		animation: pi-pop 0.8s cubic-bezier(0.2, 0.9, 0.25, 1.25) 0.1s both;
	}
	.cover-title {
		font-size: clamp(2.2rem, 7vw, 3.6rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1;
		animation: pi-rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) 0.3s both;
	}
	.cover-title b {
		color: #fff;
		-webkit-text-stroke: 0;
		text-shadow: 3px 3px 0 var(--color-ink, #08183a);
	}
	.cover-line {
		display: block;
		height: 4px;
		width: min(220px, 50vw);
		border-radius: 4px;
		background: var(--color-ink, #08183a);
		transform-origin: left center;
		animation: pi-draw 0.8s cubic-bezier(0.6, 0, 0.2, 1) 0.4s both;
	}
	.cover-tag {
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		animation: pi-rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) 0.55s both;
	}

	.pi-shade {
		position: absolute;
		inset: 0;
		z-index: 0;
		background: linear-gradient(90deg, rgba(8, 24, 58, 0.34), rgba(8, 24, 58, 0) 70%);
		opacity: 0;
		animation: pi-shade 1.6s ease-in-out 1.05s both;
	}

	@keyframes pi-turn {
		0% { transform: rotateY(0deg); }
		100% { transform: rotateY(-179deg); }
	}
	@keyframes pi-shade {
		0% { opacity: 0; }
		35% { opacity: 1; }
		100% { opacity: 0; }
	}
	@keyframes pi-pop {
		0% { opacity: 0; transform: translateY(14px) rotate(-10deg) scale(0.7); }
		100% { opacity: 1; transform: none; }
	}
	@keyframes pi-rise {
		0% { opacity: 0; transform: translateY(12px); }
		100% { opacity: 1; transform: none; }
	}
	@keyframes pi-draw {
		0% { transform: scaleX(0); }
		100% { transform: scaleX(1); }
	}
	@keyframes pi-gone {
		to { visibility: hidden; }
	}

	/* ---------- After sign-in ---------- */
	.pe {
		position: fixed;
		inset: 0;
		z-index: 290;
		overflow: hidden;
		pointer-events: all;
	}
	.pe-sheet {
		position: absolute;
		inset: 0;
		transform-origin: 0% 100%;
		will-change: transform, opacity;
		background:
			repeating-linear-gradient(180deg, transparent 0 35px, rgba(77, 163, 255, 0.22) 35px 36px),
			var(--color-paper-card, #f9fbff);
		border-bottom: 3px solid var(--color-ink, #08183a);
		box-shadow: 0 14px 30px -10px rgba(8, 24, 58, 0.45);
	}
	.pe-sheet.p3 { background-color: #cfe1fb; z-index: 1; }
	.pe-sheet.p2 { background-color: #e6f0ff; z-index: 2; }
	.pe-sheet.p1 {
		z-index: 3;
		display: grid;
		place-items: center;
		background-color: var(--color-paper-card, #f9fbff);
	}
	.pe-sheet.p1::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		width: clamp(44px, 8vw, 84px);
		aspect-ratio: 1;
		background: linear-gradient(225deg, var(--color-paper, #eaf3ff) 50%, #bcd6f7 50%);
		border-left: 3px solid var(--color-ink, #08183a);
		border-bottom: 3px solid var(--color-ink, #08183a);
		border-bottom-left-radius: 6px;
	}
	.pe-center {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.8rem;
		color: var(--color-ink, #08183a);
		animation: pe-in 0.5s cubic-bezier(0.2, 0.9, 0.25, 1.15) both;
	}
	.pe-logo { display: grid; filter: drop-shadow(4px 5px 0 rgba(8, 24, 58, 0.9)); animation: pe-bob 1.1s ease-in-out infinite; }
	.pe-text { font-size: clamp(1.3rem, 4vw, 1.9rem); font-weight: 700; letter-spacing: -0.02em; }
	.pe-dots { display: flex; gap: 6px; }
	.pe-dots i {
		width: 9px; height: 9px; border-radius: 50%;
		background: var(--color-royal, #2f4fd8);
		animation: pe-dot 0.9s ease-in-out infinite;
	}
	.pe-dots i:nth-child(2) { animation-delay: 0.12s; }
	.pe-dots i:nth-child(3) { animation-delay: 0.24s; }

	.pe.leave { pointer-events: none; }
	.pe.leave .pe-sheet {
		animation: pe-lift 1s cubic-bezier(0.7, 0, 0.2, 1) both;
	}
	.pe.leave .p1 { animation-delay: 0s; }
	.pe.leave .p2 { animation-delay: 0.14s; }
	.pe.leave .p3 { animation-delay: 0.28s; }
	.pe.leave .pe-center { animation: pe-out 0.3s ease-in both; }

	@keyframes pe-lift {
		0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
		70% { opacity: 1; }
		100% { transform: translate3d(8%, -108%, 0) rotate(-5deg); opacity: 0; }
	}
	@keyframes pe-in {
		0% { opacity: 0; transform: translateY(14px) scale(0.94); }
		100% { opacity: 1; transform: none; }
	}
	@keyframes pe-out {
		to { opacity: 0; transform: translateY(-10px); }
	}
	@keyframes pe-bob {
		0%, 100% { transform: translateY(0) rotate(-3deg); }
		50% { transform: translateY(-6px) rotate(3deg); }
	}
	@keyframes pe-dot {
		0%, 100% { transform: translateY(0); opacity: 0.45; }
		50% { transform: translateY(-6px); opacity: 1; }
	}

	@media (prefers-reduced-motion: reduce) {
		:global(:root[data-intro='open']) .pi { display: none; }
		.pe.leave .pe-sheet { animation: pe-fade 0.3s linear both; }
		.pe-logo, .pe-dots i { animation: none; }
		@keyframes pe-fade { to { opacity: 0; } }
	}
</style>
