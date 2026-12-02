<script lang="ts">
	// Small pieces of paper that flutter up the screen (behind the page) and a few
	// paper planes that glide across it. Purely decorative; hidden for reduced motion.
	type Piece = { kind: 'sheet' | 'tint' | 'plane'; x: number; s: number; d: number; delay: number; dx: number; r: number; o: number };

	const back: Piece[] = [
		{ kind: 'sheet', x: 4, s: 38, d: 26, delay: -4, dx: 90, r: -14, o: 0.9 },
		{ kind: 'plane', x: 14, s: 46, d: 31, delay: -18, dx: -70, r: 12, o: 0.95 },
		{ kind: 'tint', x: 24, s: 30, d: 23, delay: -9, dx: 60, r: 20, o: 0.9 },
		{ kind: 'sheet', x: 36, s: 46, d: 34, delay: -25, dx: -90, r: -6, o: 0.85 },
		{ kind: 'plane', x: 47, s: 34, d: 27, delay: -2, dx: 110, r: 8, o: 0.95 },
		{ kind: 'sheet', x: 58, s: 34, d: 29, delay: -14, dx: -60, r: 16, o: 0.9 },
		{ kind: 'tint', x: 68, s: 42, d: 36, delay: -30, dx: 80, r: -18, o: 0.85 },
		{ kind: 'plane', x: 78, s: 40, d: 25, delay: -11, dx: -100, r: -10, o: 0.95 },
		{ kind: 'sheet', x: 88, s: 36, d: 32, delay: -21, dx: 70, r: 10, o: 0.9 },
		{ kind: 'tint', x: 95, s: 28, d: 24, delay: -6, dx: -50, r: -22, o: 0.9 },
		{ kind: 'sheet', x: 9, s: 28, d: 38, delay: -33, dx: 40, r: 24, o: 0.8 },
		{ kind: 'plane', x: 62, s: 28, d: 33, delay: -27, dx: 90, r: 14, o: 0.9 }
	];

	const front: Piece[] = [
		{ kind: 'plane', x: 0, s: 22, d: 24, delay: -4, dx: 0, r: 0, o: 0.7 },
		{ kind: 'plane', x: 0, s: 18, d: 32, delay: -19, dx: 0, r: 0, o: 0.6 }
	];
	const fronty = [34, 78];
</script>

<div class="paper-field is-back" aria-hidden="true">
	{#each back as p, i (i)}
		<i
			class={p.kind === 'plane' ? 'plane' : p.kind === 'tint' ? 'sheet tint' : 'sheet'}
			style="--x:{p.x}%;--s:{p.s}px;--d:{p.d}s;--delay:{p.delay}s;--dx:{p.dx}px;--r:{p.r}deg;--o:{p.o}"
		></i>
	{/each}
</div>

<div class="paper-field is-front" aria-hidden="true">
	{#each front as p, i (i)}
		<i class="plane" style="--y:{fronty[i]}%;--s:{p.s}px;--d:{p.d}s;--delay:{p.delay}s;--o:{p.o}"></i>
	{/each}
</div>
